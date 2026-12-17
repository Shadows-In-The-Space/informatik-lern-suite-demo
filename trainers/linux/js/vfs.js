/**
 * Virtual Linux Filesystem (VFS) with immutable snapshots for Undo/Reset,
 * strict root containment, permissions, and path resolution.
 */

export function normalizePath(rawPath, cwd = '/home/alex', home = '/home/alex') {
  let p = (rawPath || '').trim();
  if (!p) return cwd;
  if (p === '~') p = home;
  else if (p.startsWith('~/')) p = home + p.slice(1);

  const combined = p.startsWith('/') ? p : `${cwd === '/' ? '' : cwd}/${p}`;
  const parts = combined.split('/');
  const stack = [];
  for (const seg of parts) {
    if (!seg || seg === '.') continue;
    if (seg === '..') {
      if (stack.length > 0) stack.pop();
    } else {
      stack.push(seg);
    }
  }
  return '/' + stack.join('/');
}

export function splitParent(absPath) {
  if (absPath === '/') return { parent: '/', name: '' };
  const idx = absPath.lastIndexOf('/');
  return {
    parent: idx === 0 ? '/' : absPath.slice(0, idx),
    name: absPath.slice(idx + 1),
  };
}

export function relativePath(fromDir, toPath) {
  if (fromDir === toPath) return '.';
  const fromParts = fromDir === '/' ? [] : fromDir.slice(1).split('/');
  const toParts = toPath === '/' ? [] : toPath.slice(1).split('/');
  let common = 0;
  while (
    common < fromParts.length &&
    common < toParts.length &&
    fromParts[common] === toParts[common]
  ) {
    common++;
  }
  const up = Array(fromParts.length - common).fill('..');
  const down = toParts.slice(common);
  return [...up, ...down].join('/') || '.';
}

function makeDir(children = {}, perms = 'rwxr-xr-x') {
  return {
    type: 'dir',
    perms,
    owner: 'alex',
    mtime: '2026-11-21 14:00',
    children,
  };
}

function makeFile(content = '', perms = 'rw-r--r--', extra = null) {
  const node = {
    type: 'file',
    perms,
    owner: 'alex',
    mtime: '2026-11-21 14:00',
    content,
  };
  if (extra && extra.archive) {
    node.archive = extra.archive;
  }
  return node;
}

export function getFileByteSize(node) {
  if (!node) return 0;
  if (node.type === 'dir') return 4096;
  if (node.archive && Number.isFinite(node.archive.compressedBytes)) {
    return node.archive.compressedBytes;
  }
  return new TextEncoder().encode(node.content || '').length;
}

export function estimateCompressedBytes(originalBytes, compression, entryCount = 1) {
  const orig = Math.max(0, Number(originalBytes) || 0);
  const count = Math.max(1, Number(entryCount) || 1);
  switch (compression) {
    case 'none':
      return orig + count * 64;
    case 'deflate':
      return Math.max(28, Math.round(orig * 0.48) + 24);
    case 'gzip':
      return Math.max(24, Math.round(orig * 0.45) + 20);
    case 'bzip2':
      return Math.max(20, Math.round(orig * 0.36) + 18);
    case 'xz':
      return Math.max(18, Math.round(orig * 0.29) + 16);
    default:
      return orig;
  }
}

export function sanitizeArchiveEntryPath(rawPath) {
  const cleaned = String(rawPath || '')
    .replace(/\\/g, '/')
    .replace(/^\/+/, '');
  const parts = cleaned.split('/').filter((seg) => seg && seg !== '.' && seg !== '..');
  return parts.join('/');
}

export function formatArchivePreview(archiveMeta, filename = 'archiv') {
  if (!archiveMeta) return '';
  const fmt = archiveMeta.format || 'single';
  const comp = archiveMeta.compression || 'none';
  const orig = Number(archiveMeta.originalBytes) || 0;
  const compBytes = Number(archiveMeta.compressedBytes) || orig;
  const ratio = orig > 0 ? Math.round(((orig - compBytes) / orig) * 100) : 0;
  const ratioLabel = ratio >= 0 ? `${ratio}% gespart` : `${Math.abs(ratio)}% Container-Overhead`;

  const lines = [
    `[Archiv-Vorschau: ${filename}]`,
    `Format: ${fmt} · Kompression: ${comp}`,
    `Groesse: ${orig} Bytes -> ${compBytes} Bytes (${ratioLabel})`,
  ];

  if (fmt === 'tar') {
    const entries = Array.isArray(archiveMeta.entries) ? archiveMeta.entries : [];
    lines.push(`Eintraege (${entries.length}):`);
    for (const e of entries) {
      lines.push(`  - ${e.path}${e.type === 'dir' ? '/' : ''}`);
    }
    const flagMap = { none: '', gzip: 'z', bzip2: 'j', xz: 'J' };
    const cf = flagMap[comp] || '';
    lines.push(`Anzeigen: tar -t${cf}vf ${filename}`);
    lines.push(`Entpacken: tar -x${cf}vf ${filename}`);
  } else if (fmt === 'zip') {
    const entries = Array.isArray(archiveMeta.entries) ? archiveMeta.entries : [];
    lines.push(`Eintraege (${entries.length}):`);
    for (const e of entries) {
      lines.push(`  - ${e.path}${e.type === 'dir' ? '/' : ''}`);
    }
    lines.push(`Anzeigen: unzip -l ${filename}`);
    lines.push(`Entpacken: unzip ${filename}`);
  } else {
    const origName = archiveMeta.originalName || 'datei';
    lines.push(`Originaldatei: ${origName}`);
    if (archiveMeta.innerArchive) {
      lines.push(`Enthaelt tar-Archiv mit ${(archiveMeta.innerArchive.entries || []).length} Eintraegen`);
    }
    const unpackMap = { gzip: 'gunzip -k', bzip2: 'bunzip2 -k', xz: 'unxz -k' };
    lines.push(`Entpacken: ${unpackMap[comp] || 'gunzip -k'} ${filename}`);
  }
  return lines.join('\n') + '\n';
}

export function createArchiveNode(archiveMeta, filename, perms = 'rw-r--r--') {
  const cloned = structuredClone(archiveMeta);
  return makeFile(formatArchivePreview(cloned, filename), perms, { archive: cloned });
}

function buildHotfixArchive() {
  const entries = [
    { path: 'hotfix', type: 'dir', perms: 'rwxr-xr-x' },
    {
      path: 'hotfix/README.txt',
      type: 'file',
      perms: 'rw-r--r--',
      content: 'Hotfix v2.1: Behebt API-Timeout in der Webapp.\nEntpacke dieses Archiv nach ~/projekte/webapp/.\n',
    },
    {
      path: 'hotfix/patch.conf',
      type: 'file',
      perms: 'rw-r--r--',
      content: 'API_TIMEOUT_MS=5000\nRETRY_COUNT=3\nPATCH_VERSION=2.1\n',
    },
  ];
  const origBytes = entries
    .filter((e) => e.type === 'file')
    .reduce((sum, e) => sum + new TextEncoder().encode(e.content || '').length, 0);
  const compBytes = estimateCompressedBytes(origBytes, 'bzip2', entries.length);
  return createArchiveNode(
    {
      format: 'tar',
      compression: 'bzip2',
      originalBytes: origBytes,
      compressedBytes: compBytes,
      entries,
    },
    'hotfix.tar.bz2'
  );
}

export function createInitialTree() {
  return makeDir({
    home: makeDir({
      alex: makeDir({
        '.geheim.txt': makeFile(
          'Glueckwunsch! Du hast eine versteckte Datei entdeckt.\nDateien mit einem Punkt am Anfang (.) sind unter Linux versteckt.\nMit "ls -a" machst du sie sichtbar!\n'
        ),
        'willkommen.txt': makeFile(
          'Willkommen im Linux-Terminal-Trainer!\nHier kannst du gefahrlos alle Linux-Befehle ueben.\nTipp: Probiere "pwd", "ls -la" und "cd projekte".\n'
        ),
        dokumente: makeDir({
          'notizen.txt': makeFile(
            'Einkaufsliste:\n- Kaffee\n- Linux-Buch\n- Tastatur\n'
          ),
          'todo.txt': makeFile(
            '1. Terminal-Grundlagen lernen\n2. Backup von notizen.txt anlegen\n3. Skript ausfuehrbar machen\n'
          ),
          archiv: makeDir({}),
        }),
        downloads: makeDir({
          'hotfix.tar.bz2': buildHotfixArchive(),
        }),
        bilder: makeDir({
          'urlaub_strand.jpg': makeFile('[Bilddaten: Sonnenuntergang am Meer]\n'),
          'katze.png': makeFile('[Bilddaten: Katze auf Tastatur]\n'),
        }),
        projekte: makeDir({
          webapp: makeDir({
            'README.md': makeFile('# Meine erste Webapp\nStarte mit ./start.sh\n'),
            'start.sh': makeFile('#!/usr/bin/env bash\necho "Webapp gestartet!"\n', 'rw-r--r--'),
            'index.html': makeFile('<h1>Hallo Linux!</h1>\n'),
          }),
          backup: makeDir({}),
        }),
        logs: makeDir({
          'server.log': makeFile(
            [
              '2026-11-21 09:00:01 INFO  Server gestartet auf Port 8080',
              '2026-11-21 09:12:44 WARN  Langsame Datenbankabfrage (420ms)',
              '2026-11-21 09:15:02 ERROR Verbindung zu Redis fehlgeschlagen',
              '2026-11-21 09:16:10 INFO  Wiederverbindung erfolgreich',
              '2026-11-21 10:02:33 ERROR Datei /etc/app.conf nicht lesbar',
              '2026-11-21 10:45:00 INFO  Backup abgeschlossen',
              '2026-11-21 11:11:11 ERROR Timeout bei API-Anfrage',
              '2026-11-21 11:30:00 INFO  Alles laeuft stabil',
            ].join('\n') + '\n'
          ),
        }),
      }),
    }),
    etc: makeDir(
      {
        hostname: makeFile('ubuntu-lernbox\n'),
      },
      'rwxr-xr-x'
    ),
    tmp: makeDir({}, 'rwxrwxrwt'),
  });
}

export class VirtualFS {
  constructor() {
    this.home = '/home/alex';
    this.user = 'alex';
    this.host = 'ubuntu';
    this.root = createInitialTree();
    this.cwd = this.home;
    this.prevCwd = this.home;
    this.undoStack = [];
  }

  snapshot() {
    return {
      root: structuredClone(this.root),
      cwd: this.cwd,
      prevCwd: this.prevCwd,
    };
  }

  pushSnapshot(snap) {
    this.undoStack.push(snap);
    if (this.undoStack.length > 40) this.undoStack.shift();
  }

  restoreSnapshot(snap) {
    this.root = snap.root;
    this.cwd = snap.cwd;
    this.prevCwd = snap.prevCwd || this.home;
  }

  pushUndo() {
    this.pushSnapshot(this.snapshot());
  }

  undo() {
    if (this.undoStack.length === 0) return false;
    this.restoreSnapshot(this.undoStack.pop());
    return true;
  }

  reset() {
    this.root = createInitialTree();
    this.cwd = this.home;
    this.prevCwd = this.home;
    this.undoStack = [];
  }

  resolve(rawPath) {
    return normalizePath(rawPath, this.cwd, this.home);
  }

  getNode(absPath) {
    const norm = normalizePath(absPath, '/', this.home);
    if (norm === '/') return this.root;
    const parts = norm.slice(1).split('/');
    let cur = this.root;
    for (const seg of parts) {
      if (!cur || cur.type !== 'dir' || !Object.prototype.hasOwnProperty.call(cur.children, seg)) {
        return null;
      }
      cur = cur.children[seg];
    }
    return cur;
  }

  /**
   * Trace every segment of a path so the UI can highlight the exact jump path
   * and point out the exact missing segment when typing.
   */
  tracePath(rawPath) {
    const abs = this.resolve(rawPath);
    if (abs === '/') {
      return { absPath: '/', exists: true, node: this.root, existingPrefix: '/', missingSegment: null, visited: ['/'] };
    }
    const parts = abs.slice(1).split('/');
    let cur = this.root;
    let curPath = '';
    const visited = ['/'];
    for (const seg of parts) {
      if (cur && cur.type === 'dir' && Object.prototype.hasOwnProperty.call(cur.children, seg)) {
        cur = cur.children[seg];
        curPath += '/' + seg;
        visited.push(curPath);
      } else {
        return {
          absPath: abs,
          exists: false,
          node: null,
          existingPrefix: curPath || '/',
          missingSegment: seg,
          visited,
        };
      }
    }
    return {
      absPath: abs,
      exists: true,
      node: cur,
      existingPrefix: abs,
      missingSegment: null,
      visited,
    };
  }

  mkdir(rawPath, recursive = false) {
    const abs = this.resolve(rawPath);
    if (abs === '/') return { ok: false, error: 'exists', absPath: abs };
    const existing = this.getNode(abs);
    if (existing) {
      return { ok: false, error: existing.type === 'dir' ? 'exists' : 'not_dir', absPath: abs };
    }

    const parts = abs.slice(1).split('/');
    let cur = this.root;
    let curPath = '';
    const created = [];

    for (let i = 0; i < parts.length; i++) {
      const seg = parts[i];
      curPath += '/' + seg;
      const isLast = i === parts.length - 1;
      if (Object.prototype.hasOwnProperty.call(cur.children, seg)) {
        const next = cur.children[seg];
        if (next.type !== 'dir') {
          return { ok: false, error: 'not_dir', absPath: curPath };
        }
        cur = next;
      } else {
        if (!isLast && !recursive) {
          return { ok: false, error: 'no_parent', absPath: abs, missingParent: curPath };
        }
        const nd = makeDir({});
        cur.children[seg] = nd;
        created.push(curPath);
        cur = nd;
      }
    }
    return { ok: true, absPath: abs, created };
  }

  writeFile(rawPath, content, append = false) {
    const abs = this.resolve(rawPath);
    const { parent, name } = splitParent(abs);
    const parentNode = this.getNode(parent);
    if (!parentNode || parentNode.type !== 'dir') {
      return { ok: false, error: 'no_parent', absPath: abs, parent };
    }
    const existing = parentNode.children[name];
    if (existing && existing.type === 'dir') {
      return { ok: false, error: 'is_dir', absPath: abs };
    }
    const created = !existing;
    if (existing) {
      existing.content = append ? existing.content + content : content;
      existing.mtime = '2026-11-21 16:55';
      delete existing.archive;
    } else {
      parentNode.children[name] = makeFile(content);
    }
    return { ok: true, absPath: abs, created };
  }

  writeArchiveFile(rawPath, archiveMeta, perms = 'rw-r--r--') {
    const abs = this.resolve(rawPath);
    const { parent, name } = splitParent(abs);
    const parentNode = this.getNode(parent);
    if (!parentNode || parentNode.type !== 'dir') {
      return { ok: false, error: 'no_parent', absPath: abs, parent };
    }
    const existing = parentNode.children[name];
    if (existing && existing.type === 'dir') {
      return { ok: false, error: 'is_dir', absPath: abs };
    }
    const created = !existing;
    const node = createArchiveNode(archiveMeta, name, perms);
    node.mtime = '2026-11-21 16:55';
    parentNode.children[name] = node;
    return { ok: true, absPath: abs, created };
  }

  copy(srcRaw, dstRaw, recursive = false) {
    const srcAbs = this.resolve(srcRaw);
    const srcNode = this.getNode(srcAbs);
    if (!srcNode) return { ok: false, error: 'no_src', srcAbs };
    if (srcNode.type === 'dir' && !recursive) {
      return { ok: false, error: 'dir_needs_r', srcAbs };
    }

    let dstAbs = this.resolve(dstRaw);
    const dstNode = this.getNode(dstAbs);
    if (dstNode && dstNode.type === 'dir') {
      const { name } = splitParent(srcAbs);
      dstAbs = normalizePath(`${dstAbs}/${name}`, '/', this.home);
    }
    if (dstAbs === srcAbs) {
      return { ok: false, error: 'same_file', srcAbs, dstAbs };
    }
    if (srcNode.type === 'dir' && dstAbs.startsWith(srcAbs + '/')) {
      return { ok: false, error: 'into_self', srcAbs, dstAbs };
    }
    const targetExisting = this.getNode(dstAbs);
    if (targetExisting && targetExisting.type === 'dir' && srcNode.type !== 'dir') {
      return { ok: false, error: 'dst_is_dir', srcAbs, dstAbs };
    }
    if (targetExisting && targetExisting.type !== 'dir' && srcNode.type === 'dir') {
      return { ok: false, error: 'dst_not_dir', srcAbs, dstAbs };
    }

    const { parent, name } = splitParent(dstAbs);
    const parentNode = this.getNode(parent);
    if (!parentNode || parentNode.type !== 'dir') {
      return { ok: false, error: 'no_dst_parent', dstAbs, parent };
    }
    parentNode.children[name] = structuredClone(srcNode);
    return { ok: true, srcAbs, dstAbs };
  }

  move(srcRaw, dstRaw) {
    const srcAbs = this.resolve(srcRaw);
    if (srcAbs === '/' || srcAbs === this.home) {
      return { ok: false, error: 'protected', srcAbs };
    }
    const srcNode = this.getNode(srcAbs);
    if (!srcNode) return { ok: false, error: 'no_src', srcAbs };

    let dstAbs = this.resolve(dstRaw);
    const dstNode = this.getNode(dstAbs);
    if (dstNode && dstNode.type === 'dir') {
      const { name } = splitParent(srcAbs);
      dstAbs = normalizePath(`${dstAbs}/${name}`, '/', this.home);
    }
    if (dstAbs === srcAbs) {
      return { ok: true, srcAbs, dstAbs, noop: true };
    }
    if (srcNode.type === 'dir' && dstAbs.startsWith(srcAbs + '/')) {
      return { ok: false, error: 'into_self', srcAbs, dstAbs };
    }
    const targetExisting = this.getNode(dstAbs);
    if (targetExisting && targetExisting.type === 'dir') {
      return { ok: false, error: 'dst_is_dir', srcAbs, dstAbs };
    }

    const { parent: dstParentPath, name: dstName } = splitParent(dstAbs);
    const dstParent = this.getNode(dstParentPath);
    if (!dstParent || dstParent.type !== 'dir') {
      return { ok: false, error: 'no_dst_parent', dstAbs, parent: dstParentPath };
    }

    const { parent: srcParentPath, name: srcName } = splitParent(srcAbs);
    const srcParent = this.getNode(srcParentPath);
    dstParent.children[dstName] = srcNode;
    delete srcParent.children[srcName];

    if (this.cwd === srcAbs || this.cwd.startsWith(srcAbs + '/')) {
      this.cwd = dstAbs + this.cwd.slice(srcAbs.length);
    }
    return { ok: true, srcAbs, dstAbs };
  }

  remove(rawPath, recursive = false, onlyEmptyDir = false) {
    const abs = this.resolve(rawPath);
    if (abs === '/' || abs === '/home' || abs === this.home) {
      return { ok: false, error: 'protected', absPath: abs };
    }
    const node = this.getNode(abs);
    if (!node) return { ok: false, error: 'not_found', absPath: abs };

    if (onlyEmptyDir) {
      if (node.type !== 'dir') return { ok: false, error: 'not_dir', absPath: abs };
      if (Object.keys(node.children).length > 0) return { ok: false, error: 'not_empty', absPath: abs };
    } else if (node.type === 'dir' && !recursive) {
      return { ok: false, error: 'is_dir', absPath: abs };
    }

    const { parent, name } = splitParent(abs);
    const parentNode = this.getNode(parent);
    delete parentNode.children[name];

    if (this.cwd === abs || this.cwd.startsWith(abs + '/')) {
      this.cwd = parent;
    }
    return { ok: true, absPath: abs, type: node.type };
  }

  chmod(modeStr, rawPath) {
    const abs = this.resolve(rawPath);
    const node = this.getNode(abs);
    if (!node) return { ok: false, error: 'not_found', absPath: abs };

    if (/^[0-7]{3}$/.test(modeStr)) {
      const map = ['---', '--x', '-w-', '-wx', 'r--', 'r-x', 'rw-', 'rwx'];
      node.perms = modeStr
        .split('')
        .map((d) => map[parseInt(d, 10)])
        .join('');
      return { ok: true, absPath: abs, perms: node.perms };
    }
    const chars = node.perms.split('');
    if (modeStr === '+x' || modeStr === 'u+x' || modeStr === 'a+x') {
      chars[2] = 'x';
      if (modeStr !== 'u+x') {
        chars[5] = 'x';
        chars[8] = 'x';
      }
      node.perms = chars.join('');
      return { ok: true, absPath: abs, perms: node.perms };
    }
    if (modeStr === '-x' || modeStr === 'u-x' || modeStr === 'a-x') {
      chars[2] = '-';
      if (modeStr !== 'u-x') {
        chars[5] = '-';
        chars[8] = '-';
      }
      node.perms = chars.join('');
      return { ok: true, absPath: abs, perms: node.perms };
    }
    return { ok: false, error: 'bad_mode', absPath: abs };
  }

  listAllPaths(startAbs = '/') {
    const out = [];
    const walk = (abs, node) => {
      out.push({ path: abs, node });
      if (node.type === 'dir') {
        for (const name of Object.keys(node.children).sort()) {
          const childPath = abs === '/' ? `/${name}` : `${abs}/${name}`;
          walk(childPath, node.children[name]);
        }
      }
    };
    const startNode = this.getNode(startAbs);
    if (startNode) walk(startAbs, startNode);
    return out;
  }

  expandGlob(pattern) {
    if (!pattern.includes('*') && !pattern.includes('?')) return [pattern];
    const abs = this.resolve(pattern);
    const { parent, name } = splitParent(abs);
    const parentNode = this.getNode(parent);
    if (!parentNode || parentNode.type !== 'dir') return [pattern];

    const escaped = name
      .replace(/[.+^${}()|[\]\\]/g, '\\$&')
      .replace(/\*/g, '.*')
      .replace(/\?/g, '.');
    const re = new RegExp(`^${escaped}$`);
    const matches = Object.keys(parentNode.children)
      .filter((k) => (!k.startsWith('.') || name.startsWith('.')) && re.test(k))
      .sort()
      .map((k) => (parent === '/' ? `/${k}` : `${parent}/${k}`));
    return matches.length > 0 ? matches : [pattern];
  }
}
