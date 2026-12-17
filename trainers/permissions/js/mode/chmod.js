import { MODE_MASK, SPECIAL_BITS } from '../model/types.js';

const WHO_CHARS = new Set(['u', 'g', 'o', 'a']);
const OP_CHARS = new Set(['+', '-', '=']);
const PERM_CHARS = new Set(['r', 'w', 'x', 'X', 's', 't']);
const COPY_CHARS = new Set(['u', 'g', 'o']);

export function parseChmod(text) {
  if (typeof text !== 'string') {
    return { ok: false, error: 'Modus muss eine Zeichenkette sein.', position: 0 };
  }
  const trimmed = text.trim();
  if (trimmed.length === 0) {
    return { ok: false, error: 'Kein Modus angegeben (z. B. 644, 2775 oder g+w).', position: 0 };
  }

  // Purely numeric (octal attempt: 1-4 digits, or 5 digits with leading 0 like 00755 to explicitly clear dir SUID/SGID)
  if (/^[0-9]+$/.test(trimmed)) {
    if (trimmed.length > 5 || (trimmed.length === 5 && trimmed[0] !== '0')) {
      return {
        ok: false,
        error: `Oktalmodus "${trimmed}" ist zu lang (erlaubt: 3-4 Ziffern wie 0644/2775 oder 5-stellig 00755 zum Loeschen von Verzeichnis-SGID).`,
        position: 4,
      };
    }
    for (let i = 0; i < trimmed.length; i += 1) {
      if (trimmed[i] > '7') {
        return {
          ok: false,
          error: `Ungueltige Oktalziffer "${trimmed[i]}" an Position ${i + 1} (erlaubt sind nur 0 bis 7).`,
          position: i,
        };
      }
    }
    const value = parseInt(trimmed, 8);
    return {
      ok: true,
      spec: {
        kind: 'octal',
        raw: trimmed,
        digits: trimmed.length,
        explicitClearDirSpecial: trimmed.length === 5,
        value: value & MODE_MASK,
      },
    };
  }

  // Symbolic mode: comma-separated clauses
  const clauses = [];
  let i = 0;
  while (i < trimmed.length) {
    const clauseStart = i;
    let who = '';
    while (i < trimmed.length && WHO_CHARS.has(trimmed[i])) {
      who += trimmed[i];
      i += 1;
    }

    const whoImplicit = who.length === 0;
    const targets = {
      u: whoImplicit || who.includes('a') || who.includes('u'),
      g: whoImplicit || who.includes('a') || who.includes('g'),
      o: whoImplicit || who.includes('a') || who.includes('o'),
    };

    if (i >= trimmed.length || !OP_CHARS.has(trimmed[i])) {
      return {
        ok: false,
        error: `Erwartet Operator (+, - oder =) an Position ${i + 1} in "${trimmed}".`,
        position: i,
      };
    }

    const actions = [];
    while (i < trimmed.length && OP_CHARS.has(trimmed[i])) {
      const op = trimmed[i];
      i += 1;
      const permStart = i;
      let copyFrom = null;
      const perms = new Set();

      while (i < trimmed.length && trimmed[i] !== ',' && !OP_CHARS.has(trimmed[i])) {
        const ch = trimmed[i];
        if (COPY_CHARS.has(ch)) {
          if (copyFrom !== null || perms.size > 0) {
            return {
              ok: false,
              error: `Klassenkopie "${ch}" an Position ${i + 1} darf nicht mit anderen Rechten kombiniert werden.`,
              position: i,
            };
          }
          copyFrom = ch;
          i += 1;
        } else if (PERM_CHARS.has(ch)) {
          if (copyFrom !== null) {
            return {
              ok: false,
              error: `Klassenkopie "${copyFrom}" darf nicht mit "${ch}" an Position ${i + 1} gemischt werden.`,
              position: i,
            };
          }
          perms.add(ch);
          i += 1;
        } else {
          return {
            ok: false,
            error: `Ungueltiges Rechtezeichen "${ch}" an Position ${i + 1} (erlaubt: r, w, x, X, s, t oder u/g/o).`,
            position: i,
          };
        }
      }

      if (op !== '=' && copyFrom === null && perms.size === 0) {
        return {
          ok: false,
          error: `Nach Operator "${op}" fehlt mindestens ein Rechtezeichen an Position ${permStart + 1}.`,
          position: permStart,
        };
      }

      actions.push({ op, perms: [...perms], copyFrom });
    }

    clauses.push({
      raw: trimmed.slice(clauseStart, i),
      whoImplicit,
      targets,
      actions,
    });

    if (i < trimmed.length) {
      if (trimmed[i] === ',') {
        i += 1;
        if (i >= trimmed.length) {
          return {
            ok: false,
            error: `Abschliessendes Komma ohne weitere Klausel an Position ${i}.`,
            position: i - 1,
          };
        }
      } else {
        return {
          ok: false,
          error: `Unerwartetes Zeichen "${trimmed[i]}" an Position ${i + 1}.`,
          position: i,
        };
      }
    }
  }

  return {
    ok: true,
    spec: {
      kind: 'symbolic',
      raw: trimmed,
      clauses,
    },
  };
}

function classBitsFromRwx(targets, r, w, x) {
  let bits = 0;
  if (targets.u) {
    if (r) bits |= 0o400;
    if (w) bits |= 0o200;
    if (x) bits |= 0o100;
  }
  if (targets.g) {
    if (r) bits |= 0o040;
    if (w) bits |= 0o020;
    if (x) bits |= 0o010;
  }
  if (targets.o) {
    if (r) bits |= 0o004;
    if (w) bits |= 0o002;
    if (x) bits |= 0o001;
  }
  return bits;
}

function targetClearMask(targets, isDir) {
  // Per GNU/POSIX chmod: '=' clears rwx bits of selected classes; on directories SUID/SGID are preserved unless cleared via u-s / g-s!
  let mask = 0;
  if (targets.u) mask |= 0o0700 | (isDir ? 0 : SPECIAL_BITS.SUID);
  if (targets.g) mask |= 0o0070 | (isDir ? 0 : SPECIAL_BITS.SGID);
  if (targets.o) mask |= 0o0007 | SPECIAL_BITS.STICKY;
  return mask;
}

export function applyMode(spec, inode, umask = 0o022) {
  const initialMode = inode.mode & MODE_MASK;
  const isDir = inode.type === 'd';

  if (spec.kind === 'octal') {
    // Per GNU chmod(1): on directories, 1..4-digit numeric modes (including 0755!) preserve existing SUID/SGID (0o6000)
    // unless 5 digits (e.g. 00755) are given; explicit set bits (e.g. 2775) are ORed in.
    if (isDir && !spec.explicitClearDirSpecial) {
      const preservedSpecial = initialMode & (SPECIAL_BITS.SUID | SPECIAL_BITS.SGID);
      return (preservedSpecial | (spec.value & MODE_MASK)) & MODE_MASK;
    }
    return spec.value & MODE_MASK;
  }

  let mode = initialMode;
  const cleanUmask = umask & 0o0777;

  for (const clause of spec.clauses) {
    for (const action of clause.actions) {
      let r = false;
      let w = false;
      let x = false;
      let setS = false;
      let setT = false;

      if (action.copyFrom) {
        const shift = action.copyFrom === 'u' ? 6 : action.copyFrom === 'g' ? 3 : 0;
        const src = (mode >> shift) & 0o7;
        r = Boolean(src & 0o4);
        w = Boolean(src & 0o2);
        x = Boolean(src & 0o1);
      } else {
        for (const p of action.perms) {
          if (p === 'r') r = true;
          else if (p === 'w') w = true;
          else if (p === 'x') x = true;
          else if (p === 'X') {
            // Check current mode (not stale initialMode) so `a-x,a+X` does not re-add x on regular files
            if (isDir || (mode & 0o111) !== 0) {
              x = true;
            }
          } else if (p === 's') setS = true;
          else if (p === 't') setT = true;
        }
      }

      let rwxBits = classBitsFromRwx(clause.targets, r, w, x);
      if (clause.whoImplicit) {
        rwxBits &= (~cleanUmask) & 0o0777;
      }

      let specialBits = 0;
      if (setS) {
        if (clause.targets.u) specialBits |= SPECIAL_BITS.SUID;
        if (clause.targets.g) specialBits |= SPECIAL_BITS.SGID;
      }
      if (setT && clause.targets.o) {
        specialBits |= SPECIAL_BITS.STICKY;
      }

      const combined = rwxBits | specialBits;

      if (action.op === '+') {
        mode |= combined;
      } else if (action.op === '-') {
        mode &= ~combined;
      } else if (action.op === '=') {
        const clearMask = targetClearMask(clause.targets, isDir);
        mode = (mode & ~clearMask) | combined;
      }
    }
  }

  return mode & MODE_MASK;
}
