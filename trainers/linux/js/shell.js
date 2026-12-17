/**
 * Safe Linux Bash simulator running on VirtualFS.
 * Supports 22+ commands, pipes (|), redirection (> and >>), globs (*, ?),
 * German beginner error coaching, Tab completion, and live typing preview.
 */

import { COMMAND_DOCS } from './commands_meta.js';
import {
  estimateCompressedBytes,
  getFileByteSize,
  normalizePath,
  relativePath,
  sanitizeArchiveEntryPath,
  splitParent,
} from './vfs.js';

export function tokenize(line) {
  const tokens = [];
  let cur = '';
  let quote = null;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quote) {
      if (ch === quote) quote = null;
      else cur += ch;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }
    if (/\s/.test(ch)) {
      if (cur) {
        tokens.push(cur);
        cur = '';
      }
      continue;
    }
    if (ch === '|') {
      if (cur) {
        tokens.push(cur);
        cur = '';
      }
      tokens.push('|');
      continue;
    }
    if (ch === '>') {
      if (cur) {
        tokens.push(cur);
        cur = '';
      }
      if (line[i + 1] === '>') {
        tokens.push('>>');
        i++;
      } else {
        tokens.push('>');
      }
      continue;
    }
    cur += ch;
  }
  if (cur) tokens.push(cur);
  return tokens;
}

function splitPipeline(tokens) {
  const stages = [];
  let current = [];
  let redir = null;

  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t === '|') {
      stages.push(current);
      current = [];
    } else if (t === '>' || t === '>>') {
      redir = { mode: t, target: tokens[i + 1] || '' };
      i++;
    } else {
      current.push(t);
    }
  }
  if (current.length > 0) stages.push(current);
  return { stages, redir };
}

function parseFlags(args, valueFlags = new Set()) {
  const flags = new Set();
  const values = {};
  const pos = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (valueFlags.has(a) && i + 1 < args.length) {
      values[a] = args[++i];
    } else if (a.startsWith('-') && a.length > 1 && !a.startsWith('--') && !/^-[0-9]/.test(a)) {
      for (const ch of a.slice(1)) flags.add(ch);
    } else {
      pos.push(a);
    }
  }
  return { flags, values, pos };
}

function formatTree(vfs, startAbs, showHidden = false) {
  const node = vfs.getNode(startAbs);
  if (!node) return null;
  const lines = [startAbs === vfs.cwd ? '.' : startAbs];
  const walk = (dirNode, prefix) => {
    const keys = Object.keys(dirNode.children)
      .filter((k) => showHidden || !k.startsWith('.'))
      .sort();
    keys.forEach((k, idx) => {
      const child = dirNode.children[k];
      const isLast = idx === keys.length - 1;
      const branch = isLast ? '└── ' : '├── ';
      lines.push(prefix + branch + k + (child.type === 'dir' ? '/' : ''));
      if (child.type === 'dir') {
        walk(child, prefix + (isLast ? '    ' : '│   '));
      }
    });
  };
  if (node.type === 'dir') walk(node, '');
  return lines.join('\n');
}

function buildMissingPathCoach(vfs, rawTarget, actionLabel = 'gefunden') {
  const trace = vfs.tracePath(rawTarget);
  const parentNode = vfs.getNode(trace.existingPrefix);
  let hint = `Tipp: Tippe "ls", um zu sehen, was in deinem aktuellen Ordner (${vfs.cwd}) liegt.`;

  // Helpful suggestion: check if target exists one level up or in home
  if (!rawTarget.startsWith('/') && !rawTarget.startsWith('..')) {
    const upTrace = vfs.tracePath(`../${rawTarget}`);
    if (upTrace.exists) {
      hint = `Aha! "${rawTarget}" liegt eine Ebene hoeher! Probiere es mit "../${rawTarget}".`;
    } else if (parentNode && parentNode.type === 'dir') {
      const names = Object.keys(parentNode.children);
      const lower = (trace.missingSegment || '').toLowerCase();
      const near = names.find((n) => n.toLowerCase().includes(lower) || lower.includes(n.toLowerCase()));
      if (near) {
        hint = `Meintest du vielleicht "${near}"? (Linux unterscheidet Gross- und Kleinschreibung!)`;
      }
    }
  }
  return {
    stderr: `${rawTarget}: Datei oder Verzeichnis nicht ${actionLabel}`,
    coach: `Das Segment "${trace.missingSegment || rawTarget}" existiert nicht unter ${trace.existingPrefix}. ${hint}`,
  };
}

export class ShellEngine {
  constructor(vfs) {
    this.vfs = vfs;
    this.history = [];
    this.executedCommands = [];
  }

  /**
   * Compute live visual preview in the tree WHILE the user is typing (before Enter).
   */
  previewInput(rawInput) {
    const preview = {
      targetPaths: [],
      createPaths: [],
      errorPaths: [],
      sourcePaths: [],
      hint: '',
    };
    const tokens = tokenize(rawInput.trim());
    if (tokens.length < 2) return preview;
    const { stages, redir } = splitPipeline(tokens);
    const first = stages[0] || [];
    const cmd = first[0];
    const args = first.slice(1).filter((a) => !a.startsWith('-'));

    if (cmd === 'cd' && args[0]) {
      const tr = this.vfs.tracePath(args[0]);
      if (tr.exists && tr.node.type === 'dir') {
        preview.targetPaths.push(tr.absPath);
        preview.hint = `Springt nach ${tr.absPath}`;
      } else if (tr.exists && tr.node.type === 'file') {
        preview.errorPaths.push(tr.absPath);
        preview.hint = `${tr.absPath} ist eine Datei – mit "cd" kannst du nur in Ordner wechseln.`;
      } else {
        preview.errorPaths.push(tr.existingPrefix);
        preview.hint = `"${tr.missingSegment}" existiert nicht in ${tr.existingPrefix}`;
      }
    } else if ((cmd === 'cp' || cmd === 'mv') && args.length >= 1) {
      const src = this.vfs.tracePath(args[0]);
      if (src.exists) preview.sourcePaths.push(src.absPath);
      else preview.errorPaths.push(src.existingPrefix);
      if (args[1]) {
        const dst = this.vfs.tracePath(args[1]);
        if (dst.exists) preview.targetPaths.push(dst.absPath);
        else preview.createPaths.push(dst.absPath);
        preview.hint = `${cmd === 'cp' ? 'Kopiert' : 'Verschiebt'} ${src.absPath} → ${dst.absPath}`;
      }
    } else if ((cmd === 'mkdir' || cmd === 'touch') && args[0]) {
      const tr = this.vfs.tracePath(args[0]);
      if (tr.exists) {
        preview.targetPaths.push(tr.absPath);
        preview.hint = `${tr.absPath} existiert bereits`;
      } else {
        preview.createPaths.push(tr.existingPrefix);
        preview.hint = `Erstellt ${tr.absPath}`;
      }
    } else if (['ls', 'cat', 'head', 'tail', 'rm', 'rmdir', 'chmod', 'tree'].includes(cmd) && args[0]) {
      const targetArg = cmd === 'chmod' ? args[1] : args[0];
      if (targetArg) {
        const tr = this.vfs.tracePath(targetArg);
        if (tr.exists) preview.targetPaths.push(tr.absPath);
        else preview.errorPaths.push(tr.existingPrefix);
      }
    } else if (cmd === 'tar') {
      const parsed = parseTarArgs(first.slice(1));
      if (parsed.ok && parsed.archivePath) {
        const archTr = this.vfs.tracePath(parsed.archivePath);
        if (parsed.mode === 'c') {
          if (archTr.exists) preview.targetPaths.push(archTr.absPath);
          else preview.createPaths.push(archTr.existingPrefix);
          for (const src of parsed.sources) {
            const st = this.vfs.tracePath(src);
            if (st.exists) preview.sourcePaths.push(st.absPath);
          }
          const compText = parsed.compression === 'none' ? 'unkomprimiertes .tar-Archiv' : `${parsed.compression}-Archiv`;
          preview.hint = `Packt ${parsed.sources.join(', ') || '...'} als ${compText} → ${archTr.absPath}`;
        } else {
          if (archTr.exists) preview.sourcePaths.push(archTr.absPath);
          else preview.errorPaths.push(archTr.existingPrefix);
          if (parsed.mode === 'x') {
            const dstTr = this.vfs.tracePath(parsed.destDir || '.');
            if (dstTr.exists) preview.targetPaths.push(dstTr.absPath);
            else preview.errorPaths.push(dstTr.existingPrefix);
            preview.hint = `Entpackt ${archTr.absPath} nach ${dstTr.absPath}`;
          } else {
            preview.hint = `Listet Inhalt von ${archTr.absPath} auf`;
          }
        }
      }
    } else if (['gzip', 'gunzip', 'bzip2', 'bunzip2', 'xz', 'unxz'].includes(cmd) && args[0]) {
      const tr = this.vfs.tracePath(args[0]);
      if (tr.exists) {
        preview.sourcePaths.push(tr.absPath);
        const isDecompress = cmd.startsWith('gun') || cmd.startsWith('bun') || cmd.startsWith('un') || first.includes('-d');
        preview.hint = isDecompress ? `Entpackt ${tr.absPath}` : `Komprimiert ${tr.absPath} mit ${cmd}`;
      } else {
        preview.errorPaths.push(tr.existingPrefix);
      }
    } else if (cmd === 'zip' && args.length >= 1) {
      const archArg = args[0].endsWith('.zip') ? args[0] : `${args[0]}.zip`;
      const archTr = this.vfs.tracePath(archArg);
      if (archTr.exists) preview.targetPaths.push(archTr.absPath);
      else preview.createPaths.push(archTr.existingPrefix);
      for (const s of args.slice(1)) {
        const st = this.vfs.tracePath(s);
        if (st.exists) preview.sourcePaths.push(st.absPath);
      }
      preview.hint = `Erstellt ZIP-Archiv ${archTr.absPath}`;
    } else if (cmd === 'unzip' && args[0]) {
      const { values, pos } = parseFlags(first.slice(1), new Set(['-d']));
      if (pos[0]) {
        const tr = this.vfs.tracePath(pos[0]);
        if (tr.exists) preview.sourcePaths.push(tr.absPath);
        else preview.errorPaths.push(tr.existingPrefix);
        if (values['-d']) {
          const dstTr = this.vfs.tracePath(values['-d']);
          if (dstTr.exists) preview.targetPaths.push(dstTr.absPath);
          else preview.createPaths.push(dstTr.existingPrefix);
        }
        preview.hint = first.includes('-l') ? `Listet ZIP-Inhalt von ${tr.absPath}` : `Entpackt ${tr.absPath}`;
      }
    }

    if (redir && redir.target) {
      const tr = this.vfs.tracePath(redir.target);
      if (tr.exists) preview.targetPaths.push(tr.absPath);
      else preview.createPaths.push(tr.existingPrefix);
    }

    return preview;
  }

  /**
   * Tab auto-completion for commands and paths.
   */
  complete(rawInput) {
    const match = rawInput.match(/(\S*)$/);
    const prefix = match ? match[1] : '';
    const head = rawInput.slice(0, rawInput.length - prefix.length);
    const isFirstToken = head.trim() === '' || head.trim().endsWith('|');

    if (isFirstToken) {
      const cmds = Object.keys(COMMAND_DOCS).filter((c) => c.startsWith(prefix)).sort();
      if (cmds.length === 1) return { completed: head + cmds[0] + ' ', matches: cmds };
      return { completed: rawInput, matches: cmds };
    }

    // Path completion
    const lastSlash = prefix.lastIndexOf('/');
    const dirPart = lastSlash >= 0 ? prefix.slice(0, lastSlash + 1) : '';
    const namePart = lastSlash >= 0 ? prefix.slice(lastSlash + 1) : prefix;
    const searchDir = dirPart ? this.vfs.resolve(dirPart) : this.vfs.cwd;
    const dirNode = this.vfs.getNode(searchDir);
    if (!dirNode || dirNode.type !== 'dir') return { completed: rawInput, matches: [] };

    const matches = Object.keys(dirNode.children)
      .filter((k) => k.startsWith(namePart) && (namePart.startsWith('.') || !k.startsWith('.')))
      .sort();

    if (matches.length === 1) {
      const picked = matches[0];
      const suffix = dirNode.children[picked].type === 'dir' ? '/' : ' ';
      return { completed: head + dirPart + picked + suffix, matches };
    }
    return { completed: rawInput, matches };
  }

  execute(rawLine) {
    const trimmed = (rawLine || '').trim();
    if (!trimmed) {
      return { ok: true, stdout: '', stderr: '', coach: '', effects: [], clear: false };
    }
    this.history.push(trimmed);
    const tokens = tokenize(trimmed);
    const { stages, redir } = splitPipeline(tokens);

    const mutatingCmds = new Set([
      'mkdir', 'rmdir', 'touch', 'cp', 'mv', 'rm', 'chmod',
      'tar', 'gzip', 'gunzip', 'bzip2', 'bunzip2', 'xz', 'unxz', 'zip', 'unzip',
    ]);
    const isMutating = Boolean(redir) || stages.some((st) => mutatingCmds.has(st[0]));
    const beforeSnap = isMutating ? this.vfs.snapshot() : null;

    let stdin = '';
    let lastCoach = '';
    const allEffects = [];
    let clearScreen = false;

    for (const stage of stages) {
      const res = this._runStage(stage, stdin);
      if (!res.ok) {
        if (beforeSnap) this.vfs.restoreSnapshot(beforeSnap);
        return {
          ok: false,
          stdout: '',
          stderr: res.stderr,
          coach: res.coach || '',
          effects: [],
          clear: false,
        };
      }
      stdin = res.stdout;
      if (res.coach) lastCoach = res.coach;
      if (res.effects) allEffects.push(...res.effects);
      if (res.clear) clearScreen = true;
    }

    if (redir) {
      if (!redir.target) {
        if (beforeSnap) this.vfs.restoreSnapshot(beforeSnap);
        return {
          ok: false,
          stdout: '',
          stderr: 'Syntaxfehler: Dateiname hinter Umleitung fehlt.',
          coach: 'Hinter ">" oder ">>" muss ein Dateiname stehen, z. B.: echo "Hallo" > test.txt',
          effects: [],
          clear: false,
        };
      }
      const wr = this.vfs.writeFile(
        redir.target,
        stdin.endsWith('\n') || stdin === '' ? stdin : stdin + '\n',
        redir.mode === '>>'
      );
      if (!wr.ok) {
        if (beforeSnap) this.vfs.restoreSnapshot(beforeSnap);
        return {
          ok: false,
          stdout: '',
          stderr: `Kann nicht in "${redir.target}" schreiben.`,
          coach: wr.error === 'is_dir'
            ? `"${redir.target}" ist ein Ordner, keine Datei.`
            : `Der Zielordner existiert nicht. Lege ihn zuerst mit "mkdir" an.`,
          effects: [],
          clear: false,
        };
      }
      allEffects.push({
        kind: wr.created ? 'created' : 'modified',
        path: wr.absPath,
        label: `${redir.mode === '>>' ? 'Angehaengt an' : 'Geschrieben in'} ${wr.absPath}`,
      });
      stdin = '';
      lastCoach = `Ausgabe wurde in ${wr.absPath} gespeichert! Klicke die Datei rechts im Baum an, um den Inhalt zu sehen.`;
    }

    const hasRealMutation = allEffects.some((e) => !['highlight', 'match', 'cd'].includes(e.kind));
    if (beforeSnap && hasRealMutation) {
      this.vfs.pushSnapshot(beforeSnap);
    }

    this.executedCommands.push(trimmed);
    return {
      ok: true,
      stdout: stdin,
      stderr: '',
      coach: lastCoach,
      effects: allEffects,
      clear: clearScreen,
    };
  }

  _runStage(stage, stdin) {
    const cmd = stage[0];
    const rawArgs = stage.slice(1);

    switch (cmd) {
      case 'clear':
        return { ok: true, stdout: '', clear: true };

      case 'whoami':
        return { ok: true, stdout: `${this.vfs.user}\n`, coach: `Du bist als Benutzer "${this.vfs.user}" angemeldet.` };

      case 'pwd':
        return {
          ok: true,
          stdout: `${this.vfs.cwd}\n`,
          effects: [{ kind: 'highlight', path: this.vfs.cwd, label: `Aktueller Standort: ${this.vfs.cwd}` }],
          coach: `Du befindest dich aktuell in ${this.vfs.cwd} (gelb markiert im Baum).`,
        };

      case 'history':
        return {
          ok: true,
          stdout: this.history.map((h, i) => `${String(i + 1).padStart(4)}  ${h}`).join('\n') + '\n',
        };

      case 'help': {
        const lines = ['Verfuegbare Linux-Befehle (tippe "man <befehl>" fuer Details):', ''];
        for (const [name, info] of Object.entries(COMMAND_DOCS)) {
          lines.push(`  ${name.padEnd(10)} ${info.short}`);
        }
        return { ok: true, stdout: lines.join('\n') + '\n' };
      }

      case 'man': {
        const target = rawArgs[0];
        if (!target || !COMMAND_DOCS[target]) {
          return {
            ok: false,
            stderr: `Kein Handbucheintrag fuer "${target || ''}".`,
            coach: 'Tippe "help", um alle verfuegbaren Befehle zu sehen, z. B. "man cp" oder "man grep".',
          };
        }
        const d = COMMAND_DOCS[target];
        const lines = [
          `=== ${target.toUpperCase()} (${d.category}) ===`,
          `Syntax:    ${d.syntax}`,
          `Erklaerung: ${d.explain}`,
          '',
          'Beispiele:',
          ...d.examples.map((ex) => `  $ ${ex}`),
        ];
        if (Object.keys(d.flags).length > 0) {
          lines.push('', 'Wichtige Optionen:');
          for (const [fl, desc] of Object.entries(d.flags)) {
            lines.push(`  ${fl.padEnd(6)} ${desc}`);
          }
        }
        return { ok: true, stdout: lines.join('\n') + '\n' };
      }

      case 'cd': {
        const rawTarget = rawArgs[0] || '~';
        const target = rawTarget === '-' ? this.vfs.prevCwd : rawTarget;
        const tr = this.vfs.tracePath(target);
        if (!tr.exists) return { ok: false, ...buildMissingPathCoach(this.vfs, target) };
        if (tr.node.type !== 'dir') {
          return {
            ok: false,
            stderr: `cd: ${target}: Ist kein Verzeichnis`,
            coach: `"${target}" ist eine Datei. Um eine Datei zu lesen, nutze "cat ${target}". Mit "cd" wechselst du nur in Ordner.`,
          };
        }
        const prev = this.vfs.cwd;
        this.vfs.prevCwd = prev;
        this.vfs.cwd = tr.absPath;
        return {
          ok: true,
          stdout: rawTarget === '-' ? `${tr.absPath}\n` : '',
          effects: [{ kind: 'cd', from: prev, path: tr.absPath, label: `Standort: ${prev} → ${tr.absPath}` }],
          coach: prev === tr.absPath
            ? `Du bist bereits in ${tr.absPath}.`
            : `Standort gewechselt: ${prev} → ${tr.absPath}`,
        };
      }

      case 'ls': {
        const { flags, pos } = parseFlags(rawArgs);
        const showAll = flags.has('a');
        const longFmt = flags.has('l');
        const recursive = flags.has('R');
        const target = pos[0] || '.';
        const abs = this.vfs.resolve(target);
        const node = this.vfs.getNode(abs);
        if (!node) return { ok: false, ...buildMissingPathCoach(this.vfs, target) };
        if (node.type === 'file') {
          const { name } = splitParent(abs);
          const byteLen = getFileByteSize(node);
          const out = longFmt
            ? `-${node.perms} 1 ${node.owner} ${node.owner} ${String(byteLen).padStart(5)} ${node.mtime} ${name}\n`
            : `${name}\n`;
          return { ok: true, stdout: out, effects: [{ kind: 'highlight', path: abs }] };
        }

        const formatDir = (dirAbs, dirNode) => {
          const keys = Object.keys(dirNode.children)
            .filter((k) => showAll || !k.startsWith('.'))
            .sort();
          if (longFmt) {
            return keys.map((k) => {
              const c = dirNode.children[k];
              const tChar = c.type === 'dir' ? 'd' : '-';
              const size = getFileByteSize(c);
              return `${tChar}${c.perms} 1 ${c.owner} ${c.owner} ${String(size).padStart(5)} ${c.mtime} ${k}${c.type === 'dir' ? '/' : ''}`;
            }).join('\n');
          }
          return keys.map((k) => (dirNode.children[k].type === 'dir' ? `${k}/` : k)).join('  ');
        };

        if (recursive) {
          const sections = [];
          const effects = [];
          const walkLs = (curAbs, curNode, disp) => {
            const body = formatDir(curAbs, curNode);
            sections.push(`${disp}:\n${body}`);
            const keys = Object.keys(curNode.children)
              .filter((k) => showAll || !k.startsWith('.'))
              .sort();
            for (const k of keys) {
              const childAbs = curAbs === '/' ? `/${k}` : `${curAbs}/${k}`;
              effects.push({ kind: 'highlight', path: childAbs });
              if (curNode.children[k].type === 'dir') {
                walkLs(childAbs, curNode.children[k], `${disp === '.' ? '.' : disp}/${k}`);
              }
            }
          };
          walkLs(abs, node, target);
          return { ok: true, stdout: sections.join('\n\n') + '\n', effects };
        }

        const keys = Object.keys(node.children)
          .filter((k) => showAll || !k.startsWith('.'))
          .sort();
        const effects = keys.map((k) => ({
          kind: 'highlight',
          path: abs === '/' ? `/${k}` : `${abs}/${k}`,
        }));
        if (keys.length === 0) {
          return { ok: true, stdout: '', coach: `Der Ordner ${abs} ist aktuell leer.` };
        }
        return { ok: true, stdout: formatDir(abs, node) + '\n', effects };
      }

      case 'tree': {
        const { flags, pos } = parseFlags(rawArgs);
        const abs = this.vfs.resolve(pos[0] || '.');
        const txt = formatTree(this.vfs, abs, flags.has('a'));
        if (txt === null) return { ok: false, ...buildMissingPathCoach(this.vfs, pos[0] || '.') };
        return { ok: true, stdout: txt + '\n' };
      }

      case 'mkdir': {
        const { flags, pos } = parseFlags(rawArgs);
        if (pos.length === 0) {
          return {
            ok: false,
            stderr: 'mkdir: Fehlender Ordnername',
            coach: 'Gib einen Namen an, z. B.: mkdir mein_ordner oder mkdir -p a/b/c',
          };
        }
        const effects = [];
        for (const p of pos) {
          const r = this.vfs.mkdir(p, flags.has('p'));
          if (!r.ok) {
            if (r.error === 'exists' && flags.has('p')) continue;
            if (r.error === 'exists') {
              return { ok: false, stderr: `mkdir: "${p}" existiert bereits`, coach: 'Diesen Ordner gibt es schon. Mit "mkdir -p" wird kein Fehler geworfen.' };
            }
            if (r.error === 'no_parent') {
              return {
                ok: false,
                stderr: `mkdir: Zwischenordner fuer "${p}" fehlt`,
                coach: `Du willst verschachtelte Ordner auf einmal anlegen! Nutze dafuer "mkdir -p ${p}".`,
              };
            }
            return { ok: false, stderr: `mkdir: Konnte "${p}" nicht erstellen.` };
          }
          for (const createdPath of r.created) {
            effects.push({ kind: 'created', path: createdPath, label: `Ordner erstellt: ${createdPath}` });
          }
        }
        return {
          ok: true,
          stdout: '',
          effects,
          coach: `Neuer Ordner angelegt! Siehst du ihn rechts gruen im Baum aufleuchten?`,
        };
      }

      case 'touch': {
        const { pos } = parseFlags(rawArgs);
        if (pos.length === 0) {
          return { ok: false, stderr: 'touch: Fehlender Dateiname', coach: 'Beispiel: touch notiz.txt' };
        }
        const effects = [];
        for (const p of pos) {
          const r = this.vfs.writeFile(p, '', true);
          if (!r.ok) return { ok: false, ...buildMissingPathCoach(this.vfs, p, 'erstellt') };
          effects.push({ kind: r.created ? 'created' : 'modified', path: r.absPath, label: `Datei: ${r.absPath}` });
        }
        return { ok: true, stdout: '', effects, coach: 'Leere Datei angelegt (oder Zeitstempel aktualisiert).' };
      }

      case 'cp': {
        const { flags, pos } = parseFlags(rawArgs);
        const rec = flags.has('r') || flags.has('R');
        if (pos.length < 2) {
          return {
            ok: false,
            stderr: 'cp: Quelle und Ziel benoetigt',
            coach: 'Syntax: cp <Quelle> <Ziel> – z. B.: cp dokumente/notizen.txt projekte/backup/',
          };
        }
        const dstRaw = pos[pos.length - 1];
        const sources = pos.slice(0, -1).flatMap((s) => this.vfs.expandGlob(s));
        if (sources.length > 1) {
          const dstNode = this.vfs.getNode(this.vfs.resolve(dstRaw));
          if (!dstNode || dstNode.type !== 'dir') {
            return {
              ok: false,
              stderr: `cp: Ziel "${dstRaw}" ist kein Ordner`,
              coach: 'Wenn du mehrere Dateien auf einmal kopierst, muss das Ziel ein vorhandener Ordner sein.',
            };
          }
        }
        const effects = [];
        for (const s of sources) {
          const r = this.vfs.copy(s, dstRaw, rec);
          if (!r.ok) {
            if (r.error === 'dir_needs_r') {
              return {
                ok: false,
                stderr: `cp: -r nicht angegeben; Ordner "${s}" wird uebersprungen`,
                coach: `Um einen ganzen Ordner zu kopieren, brauchst du "-r" (rekursiv): cp -r ${s} ${dstRaw}`,
              };
            }
            if (r.error === 'same_file') {
              return { ok: false, stderr: `cp: "${s}" und "${dstRaw}" sind dieselbe Datei`, coach: 'Waehle einen anderen Zielnamen oder einen Zielordner.' };
            }
            if (r.error === 'no_src') return { ok: false, ...buildMissingPathCoach(this.vfs, s) };
            return {
              ok: false,
              stderr: `cp: Ziel fuer "${dstRaw}" ungueltig oder Ordner fehlt`,
              coach: `Pruefe das Ziel im Baum oder lege den Zielordner zuerst mit "mkdir" an.`,
            };
          }
          effects.push({ kind: 'copied', from: r.srcAbs, path: r.dstAbs, label: `Kopiert: ${r.srcAbs} → ${r.dstAbs}` });
        }
        return {
          ok: true,
          stdout: '',
          effects,
          coach: `Kopiert! Das Original bleibt erhalten, die Kopie liegt jetzt unter ${effects[0]?.path}.`,
        };
      }

      case 'mv': {
        const { pos } = parseFlags(rawArgs);
        if (pos.length < 2) {
          return {
            ok: false,
            stderr: 'mv: Quelle und Ziel benoetigt',
            coach: 'Syntax: mv <Quelle> <Ziel> – verschiebt Dateien oder benennt sie um.',
          };
        }
        const dstRaw = pos[pos.length - 1];
        const sources = pos.slice(0, -1).flatMap((s) => this.vfs.expandGlob(s));
        if (sources.length > 1) {
          const dstNode = this.vfs.getNode(this.vfs.resolve(dstRaw));
          if (!dstNode || dstNode.type !== 'dir') {
            return {
              ok: false,
              stderr: `mv: Ziel "${dstRaw}" ist kein Ordner`,
              coach: 'Wenn du mehrere Dateien auf einmal verschiebst, muss das Ziel ein vorhandener Ordner sein.',
            };
          }
        }
        const effects = [];
        for (const s of sources) {
          const r = this.vfs.move(s, dstRaw);
          if (!r.ok) {
            if (r.error === 'no_src') return { ok: false, ...buildMissingPathCoach(this.vfs, s) };
            if (r.error === 'protected') {
              return { ok: false, stderr: `mv: Geschuetzter Systemordner "${s}"`, coach: 'Root "/" und dein Home-Ordner sind geschuetzt.' };
            }
            return { ok: false, stderr: `mv: Konnte "${s}" nicht nach "${dstRaw}" verschieben.` };
          }
          if (!r.noop) {
            effects.push({ kind: 'moved', from: r.srcAbs, path: r.dstAbs, label: `Verschoben: ${r.srcAbs} → ${r.dstAbs}` });
          }
        }
        return {
          ok: true,
          stdout: '',
          effects,
          coach: effects.length
            ? `Umgezogen! Im Unterschied zu "cp" ist das Original am alten Platz jetzt weg.`
            : 'Quelle und Ziel sind identisch – keine Aenderung noetig.',
        };
      }

      case 'rm': {
        const { flags, pos } = parseFlags(rawArgs);
        const rec = flags.has('r') || flags.has('R');
        const force = flags.has('f');
        if (pos.length === 0) {
          return { ok: false, stderr: 'rm: Fehlender Pfad', coach: 'Gib an, was geloescht werden soll, z. B.: rm datei.txt' };
        }
        const targets = pos.flatMap((p) => this.vfs.expandGlob(p));
        const effects = [];
        for (const t of targets) {
          const r = this.vfs.remove(t, rec, false);
          if (!r.ok) {
            if (r.error === 'not_found' && force) continue;
            if (r.error === 'protected') {
              return {
                ok: false,
                stderr: `rm: "${r.absPath}" ist geschuetzt!`,
                coach: 'Gut getestet! Im echten Linux waere "rm -rf /" fatal – hier schuetzt dich die Sandbox.',
              };
            }
            if (r.error === 'is_dir') {
              return {
                ok: false,
                stderr: `rm: "${t}" ist ein Ordner`,
                coach: `Fuer leere Ordner nutze "rmdir ${t}", fuer volle Ordner "rm -r ${t}".`,
              };
            }
            return { ok: false, ...buildMissingPathCoach(this.vfs, t) };
          }
          effects.push({ kind: 'deleted', path: r.absPath, label: `Geloescht: ${r.absPath}` });
        }
        return {
          ok: true,
          stdout: '',
          effects,
          coach: 'Geloescht! (Mit dem "Undo"-Knopf oben kannst du es jederzeit rueckgaengig machen.)',
        };
      }

      case 'rmdir': {
        const { pos } = parseFlags(rawArgs);
        if (pos.length === 0) return { ok: false, stderr: 'rmdir: Fehlender Ordnername' };
        const effects = [];
        for (const t of pos) {
          const r = this.vfs.remove(t, false, true);
          if (!r.ok) {
            if (r.error === 'not_empty') {
              return {
                ok: false,
                stderr: `rmdir: Ordner "${t}" ist nicht leer`,
                coach: `"rmdir" loescht sicherheitshalber nur leere Ordner. Schau mit "ls ${t}" hinein oder nutze "rm -r ${t}".`,
              };
            }
            return { ok: false, ...buildMissingPathCoach(this.vfs, t) };
          }
          effects.push({ kind: 'deleted', path: r.absPath, label: `Leerer Ordner entfernt: ${r.absPath}` });
        }
        return { ok: true, stdout: '', effects };
      }

      case 'echo':
        return { ok: true, stdout: rawArgs.join(' ') + '\n' };

      case 'cat': {
        const { flags, pos } = parseFlags(rawArgs);
        if (pos.length === 0) return { ok: true, stdout: stdin };
        let out = '';
        let hasArchive = false;
        const effects = [];
        for (const p of pos.flatMap((x) => this.vfs.expandGlob(x))) {
          const abs = this.vfs.resolve(p);
          const n = this.vfs.getNode(abs);
          if (!n) return { ok: false, ...buildMissingPathCoach(this.vfs, p) };
          if (n.type === 'dir') {
            return { ok: false, stderr: `cat: ${p}: Ist ein Ordner`, coach: `Fuer Ordner nutzt man "ls ${p}", fuer Dateien "cat".` };
          }
          if (n.archive) hasArchive = true;
          out += n.content;
          effects.push({ kind: 'highlight', path: abs, label: `Gelesen: ${abs}` });
        }
        if (flags.has('n')) {
          const lines = out.replace(/\n$/, '').split('\n');
          out = lines.map((l, i) => `${String(i + 1).padStart(4)}  ${l}`).join('\n') + '\n';
        }
        return {
          ok: true,
          stdout: out,
          effects,
          coach: hasArchive
            ? 'Hinweis: Im echten Linux sind Archive Binaerdateien (nicht mit cat lesbar). Nutze zum Reinschauen "tar -tvf" bzw. "unzip -l" oder zum Entpacken "gunzip -k".'
            : '',
        };
      }

      case 'head':
      case 'tail': {
        const { values, pos } = parseFlags(rawArgs, new Set(['-n']));
        const count = Math.max(1, parseInt(values['-n'] || '5', 10) || 5);
        let text = stdin;
        const effects = [];
        if (pos[0]) {
          const abs = this.vfs.resolve(pos[0]);
          const n = this.vfs.getNode(abs);
          if (!n || n.type !== 'file') return { ok: false, ...buildMissingPathCoach(this.vfs, pos[0]) };
          text = n.content;
          effects.push({ kind: 'highlight', path: abs });
        }
        const lines = text.replace(/\n$/, '').split('\n');
        const sliced = cmd === 'head' ? lines.slice(0, count) : lines.slice(-count);
        return { ok: true, stdout: (text ? sliced.join('\n') + '\n' : ''), effects };
      }

      case 'wc': {
        const { flags, pos } = parseFlags(rawArgs);
        let text = stdin;
        if (pos[0]) {
          const abs = this.vfs.resolve(pos[0]);
          const n = this.vfs.getNode(abs);
          if (!n || n.type !== 'file') return { ok: false, ...buildMissingPathCoach(this.vfs, pos[0]) };
          text = n.content;
        }
        const lines = text ? text.replace(/\n$/, '').split('\n').length : 0;
        const words = text.trim() ? text.trim().split(/\s+/).length : 0;
        const bytes = new TextEncoder().encode(text).length;
        if (flags.has('l')) return { ok: true, stdout: `${lines}\n` };
        if (flags.has('w')) return { ok: true, stdout: `${words}\n` };
        if (flags.has('c')) return { ok: true, stdout: `${bytes}\n` };
        return { ok: true, stdout: `${lines} ${words} ${bytes}${pos[0] ? ' ' + pos[0] : ''}\n` };
      }

      case 'sort': {
        const { flags, pos } = parseFlags(rawArgs);
        let text = stdin;
        if (pos[0]) {
          const abs = this.vfs.resolve(pos[0]);
          const n = this.vfs.getNode(abs);
          if (!n || n.type !== 'file') return { ok: false, ...buildMissingPathCoach(this.vfs, pos[0]) };
          text = n.content;
        }
        const lines = text ? text.replace(/\n$/, '').split('\n') : [];
        lines.sort((a, b) => (flags.has('r') ? b.localeCompare(a) : a.localeCompare(b)));
        return { ok: true, stdout: lines.length ? lines.join('\n') + '\n' : '' };
      }

      case 'uniq': {
        const { flags, pos } = parseFlags(rawArgs);
        let text = stdin;
        if (pos[0]) {
          const abs = this.vfs.resolve(pos[0]);
          const n = this.vfs.getNode(abs);
          if (!n || n.type !== 'file') return { ok: false, ...buildMissingPathCoach(this.vfs, pos[0]) };
          text = n.content;
        }
        const lines = text ? text.replace(/\n$/, '').split('\n') : [];
        const groups = [];
        for (const l of lines) {
          if (groups.length && groups[groups.length - 1].l === l) groups[groups.length - 1].c++;
          else groups.push({ l, c: 1 });
        }
        const out = groups.map((g) => (flags.has('c') ? `${String(g.c).padStart(4)} ${g.l}` : g.l)).join('\n');
        return { ok: true, stdout: out ? out + '\n' : '' };
      }

      case 'grep': {
        const { flags, pos } = parseFlags(rawArgs);
        const pattern = pos[0];
        if (!pattern) {
          return { ok: false, stderr: 'grep: Suchmuster fehlt', coach: 'Beispiel: grep ERROR logs/server.log' };
        }
        const icase = flags.has('i');
        const showNum = flags.has('n');
        const rec = flags.has('r') || flags.has('R');
        const needle = icase ? pattern.toLowerCase() : pattern;
        const matches = [];
        const effects = [];

        const searchText = (text, labelPrefix = '', absPath = '') => {
          const lines = text.replace(/\n$/, '').split('\n');
          let hit = false;
          lines.forEach((line, idx) => {
            const hay = icase ? line.toLowerCase() : line;
            if (hay.includes(needle)) {
              hit = true;
              const numPart = showNum ? `${idx + 1}:` : '';
              matches.push(`${labelPrefix}${numPart}${line}`);
            }
          });
          if (hit && absPath) effects.push({ kind: 'match', path: absPath });
        };

        if (pos.length === 1) {
          searchText(stdin);
        } else {
          const targets = pos.slice(1).flatMap((x) => this.vfs.expandGlob(x));
          const multi = targets.length > 1 || rec;
          for (const t of targets) {
            const abs = this.vfs.resolve(t);
            const node = this.vfs.getNode(abs);
            if (!node) return { ok: false, ...buildMissingPathCoach(this.vfs, t) };
            if (node.type === 'dir') {
              if (!rec) {
                return {
                  ok: false,
                  stderr: `grep: ${t} ist ein Ordner`,
                  coach: `Um alle Dateien in einem Ordner zu durchsuchen, nutze "grep -r ${pattern} ${t}".`,
                };
              }
              for (const entry of this.vfs.listAllPaths(abs)) {
                if (entry.node.type === 'file') {
                  searchText(entry.node.content, `${relativePath(this.vfs.cwd, entry.path)}:`, entry.path);
                }
              }
            } else {
              searchText(node.content, multi ? `${t}:` : '', abs);
            }
          }
        }
        return {
          ok: true,
          stdout: matches.length ? matches.join('\n') + '\n' : '',
          effects,
          coach: matches.length
            ? `${matches.length} passende Zeile(n) fuer "${pattern}" gefunden!`
            : `Keine Treffer fuer "${pattern}". Tipp: Mit "grep -i" wird Gross-/Kleinschreibung ignoriert.`,
        };
      }

      case 'find': {
        const { values, pos } = parseFlags(rawArgs, new Set(['-name', '-type']));
        const startRaw = pos[0] || '.';
        const startAbs = this.vfs.resolve(startRaw);
        if (!this.vfs.getNode(startAbs)) return { ok: false, ...buildMissingPathCoach(this.vfs, startRaw) };

        let nameRe = null;
        if (values['-name']) {
          const esc = values['-name']
            .replace(/[.+^${}()|[\]\\]/g, '\\$&')
            .replace(/\*/g, '.*')
            .replace(/\?/g, '.');
          nameRe = new RegExp(`^${esc}$`);
        }
        const wantType = values['-type'];
        const found = [];
        const effects = [];
        for (const entry of this.vfs.listAllPaths(startAbs)) {
          if (wantType === 'f' && entry.node.type !== 'file') continue;
          if (wantType === 'd' && entry.node.type !== 'dir') continue;
          const { name } = splitParent(entry.path);
          if (nameRe && !nameRe.test(name)) continue;
          const relFromStart = relativePath(startAbs, entry.path);
          const basePrefix = startRaw.replace(/\/+$/, '') || '/';
          const disp = startRaw.startsWith('/')
            ? entry.path
            : relFromStart === '.'
              ? basePrefix
              : `${basePrefix}/${relFromStart}`;
          found.push(disp);
          effects.push({ kind: 'match', path: entry.path });
        }
        return {
          ok: true,
          stdout: found.length ? found.join('\n') + '\n' : '',
          effects,
          coach: `${found.length} Treffer im Baum lila hervorgehoben!`,
        };
      }

      case 'chmod': {
        if (rawArgs.length < 2) {
          return {
            ok: false,
            stderr: 'chmod: Modus und Datei benoetigt',
            coach: 'Beispiel: chmod +x projekte/webapp/start.sh oder chmod 644 datei.txt',
          };
        }
        const [mode, target] = rawArgs;
        const r = this.vfs.chmod(mode, target);
        if (!r.ok) {
          if (r.error === 'not_found') return { ok: false, ...buildMissingPathCoach(this.vfs, target) };
          return {
            ok: false,
            stderr: `chmod: Unbekannter Modus "${mode}"`,
            coach: 'Probiere z. B. "+x", "-x", "755" oder "644".',
          };
        }
        return {
          ok: true,
          stdout: '',
          effects: [{ kind: 'modified', path: r.absPath, label: `Rechte geaendert: ${r.perms}` }],
          coach: `Rechte fuer ${r.absPath} sind jetzt "${r.perms}" (pruefe auch mit "ls -l")!`,
        };
      }

      case 'tar':
        return this._execTar(rawArgs);

      case 'gzip':
      case 'gunzip':
      case 'bzip2':
      case 'bunzip2':
      case 'xz':
      case 'unxz':
        return this._execSingleCompress(cmd, rawArgs);

      case 'zip':
        return this._execZip(rawArgs);

      case 'unzip':
        return this._execUnzip(rawArgs);

      default:
        return {
          ok: false,
          stderr: `bash: ${cmd}: Befehl nicht gefunden`,
          coach: `Den Befehl "${cmd}" kenne ich hier nicht. Tippe "help" oder schau unten ins Befehls-Lexikon!`,
        };
    }
  }

  _execTar(rawArgs) {
    const parsed = parseTarArgs(rawArgs);
    if (!parsed.ok) {
      return { ok: false, stderr: parsed.stderr, coach: parsed.coach };
    }

    if (parsed.mode === 'c') {
      if (parsed.sources.length === 0) {
        return {
          ok: false,
          stderr: 'tar: Es wurden keine Dateien oder Ordner zum Packen angegeben.',
          coach: `Beispiel: tar -c${COMP_TO_TAR_FLAG[parsed.compression] || ''}vf ${parsed.archivePath} projekte/webapp`,
        };
      }
      let baseAbs = null;
      if (parsed.destDir) {
        baseAbs = this.vfs.resolve(parsed.destDir);
        const baseNode = this.vfs.getNode(baseAbs);
        if (!baseNode || baseNode.type !== 'dir') {
          return {
            ok: false,
            stderr: `tar: ${parsed.destDir}: Basisordner fuer -C existiert nicht`,
            coach: `Pruefe den Ordner hinter "-C" oder lege ihn vorher mit "mkdir -p ${parsed.destDir}" an.`,
          };
        }
      }

      const archAbs = this.vfs.resolve(parsed.archivePath);
      const collected = collectArchiveEntries(this.vfs, parsed.sources, baseAbs, archAbs);
      if (!collected.ok) return collected;

      const origBytes = collected.entries
        .filter((e) => e.type === 'file')
        .reduce((sum, e) => sum + new TextEncoder().encode(e.content || '').length, 0);
      const compBytes = estimateCompressedBytes(origBytes, parsed.compression, collected.entries.length);

      const wr = this.vfs.writeArchiveFile(parsed.archivePath, {
        format: 'tar',
        compression: parsed.compression,
        originalBytes: origBytes,
        compressedBytes: compBytes,
        entries: collected.entries,
      });
      if (!wr.ok) {
        return {
          ok: false,
          stderr: `tar: ${parsed.archivePath}: Kann Archiv nicht erstellen.`,
          coach: wr.error === 'is_dir'
            ? `"${parsed.archivePath}" ist ein Ordner. Gib einen Dateinamen an, z. B. "${parsed.archivePath}/backup.tar.gz".`
            : `Der Zielordner existiert nicht. Lege ihn zuerst mit "mkdir -p" an.`,
        };
      }

      const stdout = parsed.verbose
        ? collected.entries.map((e) => e.path + (e.type === 'dir' ? '/' : '')).join('\n') + '\n'
        : '';
      const compNote = parsed.compression === 'none'
        ? `Hinweis: "tar" allein buendelt nur im Umzugskarton (ohne Kompression: ${origBytes} B → ${compBytes} B). Mit -z (gzip), -j (bzip2) oder -J (xz) schrumpft es zusaetzlich!`
        : `Komprimiert mit ${parsed.compression}: ${origBytes} B → ${compBytes} B. Mit "tar -t${COMP_TO_TAR_FLAG[parsed.compression]}vf ${parsed.archivePath}" kannst du jederzeit hineinschauen.`;

      return {
        ok: true,
        stdout,
        effects: [{ kind: wr.created ? 'created' : 'modified', path: wr.absPath, label: `Archiv erstellt: ${wr.absPath}` }],
        coach: compNote,
      };
    }

    // List (-t) or Extract (-x)
    const archAbs = this.vfs.resolve(parsed.archivePath);
    const archNode = this.vfs.getNode(archAbs);
    if (!archNode) return { ok: false, ...buildMissingPathCoach(this.vfs, parsed.archivePath) };
    if (archNode.type !== 'file' || !archNode.archive) {
      return {
        ok: false,
        stderr: `tar: ${parsed.archivePath}: Ist kein gueltiges tar-Archiv`,
        coach: 'Erstelle zuerst ein Archiv mit "tar -czvf archiv.tar.gz ordner" oder pruefe ~/downloads/hotfix.tar.bz2.',
      };
    }

    const unwrapped = unwrapTarArchive(archNode.archive);
    if (!unwrapped) {
      const altTool = archNode.archive.format === 'zip' ? 'unzip' : 'gunzip/bunzip2/unxz';
      return {
        ok: false,
        stderr: `tar: ${parsed.archivePath} ist kein tar-Archiv (Format: ${archNode.archive.format}).`,
        coach: `Fuer dieses Archivformat nutzt man "${altTool}" statt "tar".`,
      };
    }

    if (parsed.explicitCompression && parsed.explicitCompression !== unwrapped.compression) {
      const rightFlag = COMP_TO_TAR_FLAG[unwrapped.compression] || '';
      return {
        ok: false,
        stderr: `tar: Falsche Kompressionsoption fuer ${parsed.archivePath} (ist ${unwrapped.compression}, nicht ${parsed.explicitCompression}).`,
        coach: `Dieses Archiv nutzt "${unwrapped.compression}". Verwende "-${parsed.mode}${rightFlag}vf ${parsed.archivePath}" (oder lass das Kompressions-Flag ganz weg).`,
      };
    }

    const entries = unwrapped.archive.entries || [];

    if (parsed.mode === 't') {
      const lines = entries.map((e) => {
        if (!parsed.verbose) return e.path + (e.type === 'dir' ? '/' : '');
        const permStr = (e.type === 'dir' ? 'd' : '-') + (e.perms || (e.type === 'dir' ? 'rwxr-xr-x' : 'rw-r--r--'));
        const sz = e.type === 'dir' ? 0 : new TextEncoder().encode(e.content || '').length;
        return `${permStr} alex/alex ${String(sz).padStart(6)} 2026-11-21 14:00 ${e.path}${e.type === 'dir' ? '/' : ''}`;
      });
      return {
        ok: true,
        stdout: lines.length ? lines.join('\n') + '\n' : '',
        effects: [{ kind: 'highlight', path: archAbs, label: `Archiv geprueft: ${archAbs}` }],
        coach: `${entries.length} Eintraege in ${parsed.archivePath} aufgelistet (ohne etwas zu entpacken).`,
      };
    }

    // Extract (-x)
    const destAbs = parsed.destDir ? this.vfs.resolve(parsed.destDir) : this.vfs.cwd;
    const destNode = this.vfs.getNode(destAbs);
    if (!destNode || destNode.type !== 'dir') {
      return {
        ok: false,
        stderr: `tar: Zielordner "${parsed.destDir}" existiert nicht`,
        coach: `Lege den Zielordner zuerst mit "mkdir -p ${parsed.destDir}" an.`,
      };
    }

    const extracted = extractEntriesIntoDir(this.vfs, destAbs, entries);
    const stdout = parsed.verbose
      ? entries.map((e) => e.path + (e.type === 'dir' ? '/' : '')).join('\n') + '\n'
      : '';

    return {
      ok: true,
      stdout,
      effects: extracted.effects,
      coach: `${extracted.count} Objekt(e) sicher nach ${destAbs} entpackt!`,
    };
  }

  _execSingleCompress(cmd, rawArgs) {
    const toolMap = {
      gzip: { comp: 'gzip', ext: '.gz', tarAlt: '.tgz', mode: 'compress', unpackCmd: 'gunzip' },
      gunzip: { comp: 'gzip', ext: '.gz', tarAlt: '.tgz', mode: 'decompress', unpackCmd: 'gunzip' },
      bzip2: { comp: 'bzip2', ext: '.bz2', tarAlt: '.tbz2', mode: 'compress', unpackCmd: 'bunzip2' },
      bunzip2: { comp: 'bzip2', ext: '.bz2', tarAlt: '.tbz2', mode: 'decompress', unpackCmd: 'bunzip2' },
      xz: { comp: 'xz', ext: '.xz', tarAlt: '.txz', mode: 'compress', unpackCmd: 'unxz' },
      unxz: { comp: 'xz', ext: '.xz', tarAlt: '.txz', mode: 'decompress', unpackCmd: 'unxz' },
    };
    const spec = toolMap[cmd];
    const { flags, pos } = parseFlags(rawArgs);
    const keep = flags.has('k');
    const decompress = spec.mode === 'decompress' || flags.has('d');

    if (pos.length === 0) {
      return {
        ok: false,
        stderr: `${cmd}: Dateiname fehlt`,
        coach: decompress ? `Beispiel: ${cmd} logs/server.log${spec.ext}` : `Beispiel: ${cmd} -k logs/server.log`,
      };
    }

    const targets = pos.flatMap((p) => this.vfs.expandGlob(p));
    const effects = [];

    for (const t of targets) {
      const abs = this.vfs.resolve(t);
      const node = this.vfs.getNode(abs);
      if (!node) return { ok: false, ...buildMissingPathCoach(this.vfs, t) };

      if (decompress) {
        if (node.type !== 'file' || !node.archive) {
          return {
            ok: false,
            stderr: `${cmd}: "${t}" ist kein komprimiertes ${spec.ext}-Archiv`,
            coach: `Zum Entpacken braucht ${cmd} eine mit ${spec.comp} gepackte Datei (${spec.ext}).`,
          };
        }
        const archComp = node.archive.compression;
        if (archComp !== spec.comp) {
          const rightCmd = { gzip: 'gunzip', bzip2: 'bunzip2', xz: 'unxz', deflate: 'unzip' }[archComp] || 'tar';
          return {
            ok: false,
            stderr: `${cmd}: "${t}" wurde mit ${archComp} erstellt, nicht mit ${spec.comp}.`,
            coach: `Fuer ${archComp}-Dateien nutzt man "${rightCmd} ${t}".`,
          };
        }

        let outAbs;
        if (abs.endsWith(spec.ext)) {
          outAbs = abs.slice(0, -spec.ext.length);
        } else if (abs.endsWith(spec.tarAlt)) {
          outAbs = abs.slice(0, -spec.tarAlt.length) + '.tar';
        } else if (node.archive.originalName) {
          const { parent } = splitParent(abs);
          outAbs = normalizePath(`${parent === '/' ? '' : parent}/${node.archive.originalName}`, '/', this.vfs.home);
        } else {
          outAbs = `${abs}.out`;
        }

        if (node.archive.format === 'tar') {
          const innerMeta = {
            format: 'tar',
            compression: 'none',
            originalBytes: node.archive.originalBytes,
            compressedBytes: estimateCompressedBytes(node.archive.originalBytes, 'none', (node.archive.entries || []).length),
            entries: structuredClone(node.archive.entries || []),
          };
          const wr = this.vfs.writeArchiveFile(outAbs, innerMeta, node.perms);
          if (!wr.ok) return { ok: false, stderr: `${cmd}: Konnte "${outAbs}" nicht schreiben.` };
          effects.push({ kind: wr.created ? 'created' : 'modified', path: wr.absPath, label: `Entpackt: ${wr.absPath}` });
        } else if (node.archive.innerArchive && node.archive.innerArchive.format === 'tar') {
          const innerMeta = structuredClone(node.archive.innerArchive);
          const wr = this.vfs.writeArchiveFile(outAbs, innerMeta, node.archive.originalPerms || node.perms);
          if (!wr.ok) return { ok: false, stderr: `${cmd}: Konnte "${outAbs}" nicht schreiben.` };
          effects.push({ kind: wr.created ? 'created' : 'modified', path: wr.absPath, label: `Entpackt: ${wr.absPath}` });
        } else {
          const wr = this.vfs.writeFile(outAbs, node.archive.originalContent || '', false);
          if (!wr.ok) return { ok: false, stderr: `${cmd}: Konnte "${outAbs}" nicht schreiben.` };
          const outNode = this.vfs.getNode(wr.absPath);
          if (outNode && node.archive.originalPerms) outNode.perms = node.archive.originalPerms;
          effects.push({ kind: wr.created ? 'created' : 'modified', path: wr.absPath, label: `Entpackt: ${wr.absPath}` });
        }

        if (!keep) {
          this.vfs.remove(abs, false, false);
          effects.push({ kind: 'deleted', path: abs, label: `Archiv ersetzt: ${abs}` });
        }
      } else {
        // Compress
        if (node.type === 'dir') {
          const tarFlag = COMP_TO_TAR_FLAG[spec.comp] || 'z';
          return {
            ok: false,
            stderr: `${cmd}: "${t}" ist ein Ordner – ${cmd} komprimiert nur einzelne Dateien!`,
            coach: `Fuer ganze Ordner erst mit tar einpacken: tar -c${tarFlag}vf ${t.replace(/\/+$/, '')}.tar${spec.ext} ${t}`,
          };
        }
        if (node.archive && node.archive.compression && node.archive.compression !== 'none') {
          return {
            ok: false,
            stderr: `${cmd}: "${t}" ist bereits komprimiert (${node.archive.compression}).`,
            coach: 'Doppelt komprimieren spart meist keinen Platz – mit "tar" oder "-k" arbeiten.',
          };
        }

        const origBytes = getFileByteSize(node);
        const compBytes = estimateCompressedBytes(origBytes, spec.comp, 1);
        const { name } = splitParent(abs);
        const outAbs = `${abs}${spec.ext}`;
        const archiveMeta = {
          format: 'single',
          compression: spec.comp,
          originalName: name,
          originalBytes: origBytes,
          compressedBytes: compBytes,
          originalContent: node.archive ? undefined : node.content,
          originalPerms: node.perms,
          innerArchive: node.archive?.format === 'tar' ? structuredClone(node.archive) : undefined,
        };

        const wr = this.vfs.writeArchiveFile(outAbs, archiveMeta, node.perms);
        if (!wr.ok) return { ok: false, stderr: `${cmd}: Konnte "${outAbs}" nicht erstellen.` };
        effects.push({ kind: wr.created ? 'created' : 'modified', path: wr.absPath, label: `Komprimiert: ${wr.absPath}` });

        if (!keep) {
          this.vfs.remove(abs, false, false);
          effects.push({ kind: 'deleted', path: abs, label: `Original ersetzt: ${abs}` });
        }
      }
    }

    return {
      ok: true,
      stdout: '',
      effects,
      coach: decompress
        ? `Entpackt! ${keep ? 'Archiv dank "-k" behalten.' : 'Das Archiv wurde durch die Originaldatei ersetzt (behalten mit "-k").'}`
        : `Komprimiert mit ${spec.comp}! ${keep ? 'Original dank "-k" behalten.' : 'Ohne "-k" ersetzt ' + cmd + ' die Originaldatei.'}`,
    };
  }

  _execZip(rawArgs) {
    const { flags, pos } = parseFlags(rawArgs);
    const rec = flags.has('r') || flags.has('R');
    if (pos.length < 2) {
      return {
        ok: false,
        stderr: 'zip: Archivname und mindestens eine Quelle benoetigt',
        coach: 'Syntax: zip [-r] <Archiv.zip> <Dateien/Ordner> – z. B.: zip -r dokumente.zip dokumente',
      };
    }

    const archRaw = pos[0].endsWith('.zip') ? pos[0] : `${pos[0]}.zip`;
    const archAbs = this.vfs.resolve(archRaw);
    const sources = pos.slice(1);

    if (!rec) {
      for (const s of sources) {
        const node = this.vfs.getNode(this.vfs.resolve(s));
        if (node && node.type === 'dir') {
          return {
            ok: false,
            stderr: `zip: "${s}" ist ein Ordner – ohne "-r" werden nur leere Ordnerhuelse gepackt.`,
            coach: `Fuer Ordner mit Inhalt immer "-r" angeben: zip -r ${archRaw} ${s}`,
          };
        }
      }
    }

    const collected = collectArchiveEntries(this.vfs, sources, null, archAbs);
    if (!collected.ok) return collected;

    const origBytes = collected.entries
      .filter((e) => e.type === 'file')
      .reduce((sum, e) => sum + new TextEncoder().encode(e.content || '').length, 0);
    const compBytes = estimateCompressedBytes(origBytes, 'deflate', collected.entries.length);

    const wr = this.vfs.writeArchiveFile(archRaw, {
      format: 'zip',
      compression: 'deflate',
      originalBytes: origBytes,
      compressedBytes: compBytes,
      entries: collected.entries,
    });
    if (!wr.ok) {
      return {
        ok: false,
        stderr: `zip: Konnte "${archRaw}" nicht erstellen.`,
        coach: 'Pruefe, ob der Zielordner existiert.',
      };
    }

    const pct = origBytes > 0 ? Math.max(0, Math.round(((origBytes - compBytes) / origBytes) * 100)) : 0;
    const outLines = collected.entries.map((e) =>
      e.type === 'dir' ? `  adding: ${e.path}/ (stored 0%)` : `  adding: ${e.path} (deflated ${pct}%)`
    );

    return {
      ok: true,
      stdout: outLines.join('\n') + '\n',
      effects: [{ kind: wr.created ? 'created' : 'modified', path: wr.absPath, label: `ZIP erstellt: ${wr.absPath}` }],
      coach: `ZIP-Archiv ${wr.absPath} erstellt (${origBytes} B → ${compBytes} B). Mit "unzip -l ${archRaw}" hineinschauen!`,
    };
  }

  _execUnzip(rawArgs) {
    const { flags, values, pos } = parseFlags(rawArgs, new Set(['-d']));
    if (pos.length === 0) {
      return {
        ok: false,
        stderr: 'unzip: Archivname fehlt',
        coach: 'Beispiel: unzip -l dokumente.zip oder unzip dokumente.zip -d zielordner/',
      };
    }

    const archRaw = pos[0];
    const archAbs = this.vfs.resolve(archRaw);
    const archNode = this.vfs.getNode(archAbs);
    if (!archNode) return { ok: false, ...buildMissingPathCoach(this.vfs, archRaw) };
    if (archNode.type !== 'file' || !archNode.archive || archNode.archive.format !== 'zip') {
      return {
        ok: false,
        stderr: `unzip: "${archRaw}" ist kein gueltiges ZIP-Archiv`,
        coach: archNode.archive?.format === 'tar'
          ? `Das ist ein tar-Archiv – nutze "tar -xvf ${archRaw}" statt "unzip".`
          : 'Erstelle zuerst ein ZIP-Archiv mit "zip -r archiv.zip ordner".',
      };
    }

    const entries = archNode.archive.entries || [];
    if (flags.has('l')) {
      const lines = [
        `Archive:  ${archRaw}`,
        '  Length      Date    Time    Name',
        '---------  ---------- -----   ----',
      ];
      let total = 0;
      for (const e of entries) {
        const sz = e.type === 'dir' ? 0 : new TextEncoder().encode(e.content || '').length;
        total += sz;
        lines.push(`${String(sz).padStart(9)}  2026-11-21 14:00   ${e.path}${e.type === 'dir' ? '/' : ''}`);
      }
      lines.push('---------                     -------');
      lines.push(`${String(total).padStart(9)}                     ${entries.length} files`);
      return {
        ok: true,
        stdout: lines.join('\n') + '\n',
        effects: [{ kind: 'highlight', path: archAbs, label: `ZIP geprueft: ${archAbs}` }],
        coach: `Inhalt von ${archRaw} aufgelistet (ohne zu entpacken).`,
      };
    }

    let destAbs = this.vfs.cwd;
    if (values['-d']) {
      const mk = this.vfs.mkdir(values['-d'], true);
      if (!mk.ok && mk.error !== 'exists') {
        return { ok: false, stderr: `unzip: Konnte Zielordner "${values['-d']}" nicht erstellen.` };
      }
      destAbs = this.vfs.resolve(values['-d']);
    }

    const extracted = extractEntriesIntoDir(this.vfs, destAbs, entries);
    const outLines = [`Archive:  ${archRaw}`];
    for (const e of entries) {
      outLines.push(e.type === 'dir' ? `   creating: ${e.path}/` : `  inflating: ${e.path}`);
    }

    return {
      ok: true,
      stdout: outLines.join('\n') + '\n',
      effects: extracted.effects,
      coach: `ZIP-Archiv (${extracted.count} Objekte) nach ${destAbs} entpackt!`,
    };
  }
}

const TAR_COMP_FLAGS = { z: 'gzip', j: 'bzip2', J: 'xz' };
const COMP_TO_TAR_FLAG = { none: '', gzip: 'z', bzip2: 'j', xz: 'J' };

function parseTarArgs(rawArgs) {
  let mode = null;
  let explicitCompression = null;
  let verbose = false;
  let archivePath = null;
  let destDir = null;
  const sources = [];

  for (let i = 0; i < rawArgs.length; i++) {
    const a = rawArgs[i];
    if (a === '-C' || a === '--directory') {
      if (i + 1 >= rawArgs.length) {
        return { ok: false, stderr: 'tar: Hinter "-C" fehlt der Zielordner.', coach: 'Beispiel: tar -xjvf archiv.tar.bz2 -C projekte/webapp' };
      }
      destDir = rawArgs[++i];
      continue;
    }
    if (a.startsWith('--directory=')) {
      destDir = a.slice('--directory='.length);
      continue;
    }
    const isFlagToken = (a.startsWith('-') && a.length > 1 && !a.startsWith('--')) || (i === 0 && /^[cxtvzjJf]+$/.test(a));
    if (isFlagToken) {
      const chars = a.startsWith('-') ? a.slice(1) : a;
      for (let k = 0; k < chars.length; k++) {
        const ch = chars[k];
        if (ch === 'c' || ch === 'x' || ch === 't') {
          if (mode && mode !== ch) {
            return {
              ok: false,
              stderr: `tar: Nur eine Hauptaktion erlaubt (-c, -x oder -t), nicht "-${mode}" und "-${ch}" gleichzeitig.`,
              coach: 'Waehle genau eine Aktion: -c (erstellen), -x (entpacken) oder -t (auflisten).',
            };
          }
          mode = ch;
        } else if (TAR_COMP_FLAGS[ch]) {
          const nextComp = TAR_COMP_FLAGS[ch];
          if (explicitCompression && explicitCompression !== nextComp) {
            return {
              ok: false,
              stderr: 'tar: Mehrere Kompressionsverfahren gleichzeitig (-z, -j, -J) sind nicht moeglich.',
              coach: 'Waehle hoechstens eine Kompression: -z (gzip), -j (bzip2) oder -J (xz).',
            };
          }
          explicitCompression = nextComp;
        } else if (ch === 'v') {
          verbose = true;
        } else if (ch === 'f') {
          if (k < chars.length - 1) {
            return {
              ok: false,
              stderr: `tar: Option "-f" muss direkt am Ende vor dem Archivnamen stehen (nicht "${a}").`,
              coach: `Hinter "-f" erwartet tar sofort den Archiv-Dateinamen! Schreibe z. B. "-${chars.replace('f', '')}f" statt "${a}".`,
            };
          }
          if (i + 1 >= rawArgs.length) {
            return {
              ok: false,
              stderr: 'tar: Hinter "-f" fehlt der Dateiname des Archivs.',
              coach: 'Beispiel: tar -czvf backup.tar.gz dokumente',
            };
          }
          archivePath = rawArgs[++i];
        } else {
          return {
            ok: false,
            stderr: `tar: Unbekannte Option "-${ch}"`,
            coach: 'Gueltige tar-Optionen hier: -c (erstellen), -x (entpacken), -t (auflisten), -v (anzeigen), -f (Archiv), -z (gzip), -j (bzip2), -J (xz), -C (Zielordner).',
          };
        }
      }
    } else {
      sources.push(a);
    }
  }

  if (!mode) {
    return {
      ok: false,
      stderr: 'tar: Hauptaktion fehlt (-c, -x oder -t).',
      coach: 'Was soll tar tun? "-c" erstellt ein Archiv, "-t" zeigt den Inhalt, "-x" entpackt.',
    };
  }
  if (!archivePath) {
    return {
      ok: false,
      stderr: 'tar: Archivdatei mit "-f <Name>" fehlt.',
      coach: 'Vergiss "-f" vor dem Archivnamen nicht, z. B.: tar -czvf archiv.tar.gz dokumente',
    };
  }

  return {
    ok: true,
    mode,
    compression: explicitCompression || 'none',
    explicitCompression,
    verbose,
    archivePath,
    destDir,
    sources,
  };
}

function collectArchiveEntries(vfs, rawSources, baseAbs, excludeAbsPath) {
  const expanded = rawSources.flatMap((s) => (baseAbs ? [s] : vfs.expandGlob(s)));
  const entries = [];

  for (const s of expanded) {
    const abs = baseAbs && !s.startsWith('/') && !s.startsWith('~')
      ? normalizePath(s, baseAbs, vfs.home)
      : vfs.resolve(s);
    const node = vfs.getNode(abs);
    if (!node) return { ok: false, ...buildMissingPathCoach(vfs, s) };

    let rootEntryName;
    if (baseAbs) {
      rootEntryName = sanitizeArchiveEntryPath(relativePath(baseAbs, abs));
    } else if (!s.startsWith('/') && !s.startsWith('~') && !s.startsWith('..')) {
      rootEntryName = sanitizeArchiveEntryPath(s);
    } else {
      rootEntryName = sanitizeArchiveEntryPath(splitParent(abs).name);
    }
    if (!rootEntryName) rootEntryName = 'root';

    const walk = (curAbs, curNode, relEntryPath) => {
      if (curAbs === excludeAbsPath) return;
      if (curNode.type === 'dir') {
        entries.push({ path: relEntryPath, type: 'dir', perms: curNode.perms });
        for (const k of Object.keys(curNode.children).sort()) {
          const childAbs = curAbs === '/' ? `/${k}` : `${curAbs}/${k}`;
          walk(childAbs, curNode.children[k], `${relEntryPath}/${k}`);
        }
      } else {
        entries.push({
          path: relEntryPath,
          type: 'file',
          perms: curNode.perms,
          content: curNode.content,
        });
      }
    };

    walk(abs, node, rootEntryName);
  }
  return { ok: true, entries };
}

function unwrapTarArchive(archiveMeta) {
  if (!archiveMeta) return null;
  if (archiveMeta.format === 'tar') {
    return { archive: archiveMeta, compression: archiveMeta.compression || 'none' };
  }
  if (archiveMeta.format === 'single' && archiveMeta.innerArchive?.format === 'tar') {
    return { archive: archiveMeta.innerArchive, compression: archiveMeta.compression || 'none' };
  }
  return null;
}

function extractEntriesIntoDir(vfs, destAbs, entries) {
  const effects = [];
  let count = 0;

  for (const entry of entries) {
    const safeRel = sanitizeArchiveEntryPath(entry.path);
    if (!safeRel) continue;
    const targetAbs = destAbs === '/' ? `/${safeRel}` : `${destAbs}/${safeRel}`;
    if (entry.type === 'dir') {
      const mk = vfs.mkdir(targetAbs, true);
      if (mk.ok) {
        for (const created of mk.created) {
          effects.push({ kind: 'created', path: created, label: `Ordner entpackt: ${created}` });
        }
      }
      const dNode = vfs.getNode(targetAbs);
      if (dNode && entry.perms) dNode.perms = entry.perms;
      count++;
    } else {
      const { parent } = splitParent(targetAbs);
      if (!vfs.getNode(parent)) {
        const mk = vfs.mkdir(parent, true);
        if (mk.ok) {
          for (const created of mk.created) {
            effects.push({ kind: 'created', path: created });
          }
        }
      }
      const wr = vfs.writeFile(targetAbs, entry.content || '', false);
      if (wr.ok) {
        const fNode = vfs.getNode(wr.absPath);
        if (fNode && entry.perms) fNode.perms = entry.perms;
        effects.push({ kind: wr.created ? 'created' : 'modified', path: wr.absPath, label: `Entpackt: ${wr.absPath}` });
        count++;
      }
    }
  }
  return { effects, count };
}
