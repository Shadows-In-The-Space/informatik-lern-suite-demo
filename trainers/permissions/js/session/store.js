import {
  MAX_INODES,
  cloneWorld,
  countInodes,
  getGroupByGid,
  getGroupByName,
  getInode,
  getUserByName,
  getUserByUid,
  isValidEntryName,
} from '../model/types.js';
import { createCourseWorld, createInode, attachEntry } from '../model/world.js';
import { parseChmod, applyMode } from '../mode/chmod.js';
import { formatModeString, formatOctal4, buildLslAnatomy } from '../mode/format.js';
import { parseUmask, creationMode } from '../mode/umask.js';
import { checkAccess, getCanonicalPath, resolvePath } from '../access/evaluator.js';
import { SPECIAL_BITS } from '../model/types.js';

const MAX_UNDO = 50;

export function createInitialState({
  world = null,
  activeUid = 1000,
  cwd = '/srv/projekt',
  umask = 0o022,
  selectedPath = '/srv/projekt/entwurf.txt',
  previewUid = 1001,
  previewOp = 'read',
  questId = null,
} = {}) {
  const freshWorld = world ? cloneWorld(world) : createCourseWorld();
  return {
    world: freshWorld,
    activeUid,
    cwd,
    umask,
    selectedPath,
    previewUid,
    previewOp,
    questId,
    history: [],
    lastTrace: null,
  };
}

function captureSnapshot(state) {
  return {
    world: cloneWorld(state.world),
    activeUid: state.activeUid,
    cwd: state.cwd,
    umask: state.umask,
    selectedPath: state.selectedPath,
  };
}

function pushSnapshot(history, snap) {
  const next = [...history, snap];
  return next.length > MAX_UNDO ? next.slice(next.length - MAX_UNDO) : next;
}

function isInodeReferenced(world, inodeId) {
  if (inodeId === world.rootId) return true;
  for (const node of Object.values(world.inodes)) {
    if (node.type === 'd' && node.children) {
      for (const cid of Object.values(node.children)) {
        if (cid === inodeId) return true;
      }
    }
  }
  return false;
}

export function dispatch(state, action) {
  if (!action || typeof action.type !== 'string') {
    return { state, result: { ok: false, message: 'Ungueltige Aktion.' } };
  }

  // UI-only non-mutating selections
  if (action.type === 'SELECT_PATH') {
    return {
      state: { ...state, selectedPath: action.path },
      result: { ok: true, message: `Ausgewaehlt: ${action.path}` },
    };
  }
  if (action.type === 'SET_PREVIEW') {
    return {
      state: {
        ...state,
        previewUid: action.previewUid ?? state.previewUid,
        previewOp: action.previewOp ?? state.previewOp,
      },
      result: { ok: true, message: 'Vorschau aktualisiert.' },
    };
  }

  if (action.type === 'UNDO') {
    if (state.history.length === 0) {
      return {
        state,
        result: { ok: false, message: 'Kein Schritt zum Rueckgaengigmachen vorhanden.' },
      };
    }
    const prev = state.history[state.history.length - 1];
    const nextState = {
      ...state,
      world: cloneWorld(prev.world),
      activeUid: prev.activeUid,
      cwd: prev.cwd,
      umask: prev.umask,
      selectedPath: prev.selectedPath,
      history: state.history.slice(0, -1),
      lastTrace: null,
    };
    return {
      state: nextState,
      result: { ok: true, message: 'Letzte Aenderung rueckgaengig gemacht.' },
    };
  }

  if (action.type === 'RESET') {
    const nextState = createInitialState(action.preset || {});
    return {
      state: nextState,
      result: { ok: true, message: 'Sitzung auf Ausgangszustand zurueckgesetzt.' },
    };
  }

  const actor = getUserByUid(state.world, state.activeUid);
  if (!actor) {
    return { state, result: { ok: false, message: 'Aktives Benutzerkonto nicht gefunden.' } };
  }

  if (action.type === 'SU') {
    const targetUser = getUserByName(state.world, action.userName);
    if (!targetUser) {
      return {
        state,
        result: {
          ok: false,
          errno: 'ENOENT',
          message: `Benutzer "${action.userName}" existiert nicht. Verfuegbar: ${Object.values(state.world.users).map((u) => u.name).join(', ')}.`,
        },
      };
    }
    const snap = captureSnapshot(state);
    const nextState = {
      ...state,
      activeUid: targetUser.uid,
      history: pushSnapshot(state.history, snap),
    };
    return {
      state: nextState,
      result: {
        ok: true,
        message: `Aktive Identitaet gewechselt zu "${targetUser.name}" (UID ${targetUser.uid}).`,
      },
    };
  }

  if (action.type === 'UMASK') {
    if (action.maskText === undefined || action.maskText === '') {
      return {
        state,
        result: {
          ok: true,
          output: formatOctal4(state.umask),
          message: `Aktuelle umask: ${formatOctal4(state.umask)}`,
        },
      };
    }
    const parsed = parseUmask(action.maskText);
    if (!parsed.ok) {
      return { state, result: { ok: false, errno: 'EINVAL', message: parsed.error } };
    }
    const snap = captureSnapshot(state);
    const nextState = {
      ...state,
      umask: parsed.value,
      history: pushSnapshot(state.history, snap),
    };
    return {
      state: nextState,
      result: {
        ok: true,
        message: `umask auf ${formatOctal4(parsed.value)} gesetzt (wirkt erst bei neuen Dateien/Ordnern).`,
      },
    };
  }

  if (action.type === 'CD') {
    const rawTarget = action.path && action.path.trim() ? action.path.trim() : actor.home || '/';
    const trace = checkAccess(state.world, actor, 'enter', rawTarget, { cwd: state.cwd });
    if (!trace.allowed) {
      return {
        state: { ...state, lastTrace: trace },
        result: { ok: false, errno: trace.errno, message: trace.reason, trace },
      };
    }
    const snap = captureSnapshot(state);
    const nextState = {
      ...state,
      cwd: trace.path,
      history: pushSnapshot(state.history, snap),
      lastTrace: trace,
    };
    return {
      state: nextState,
      result: { ok: true, message: `Gewechselt nach ${trace.path}`, trace },
    };
  }

  if (action.type === 'CHMOD') {
    const parsed = parseChmod(action.modeText);
    if (!parsed.ok) {
      return {
        state,
        result: { ok: false, errno: 'EINVAL', position: parsed.position, message: parsed.error },
      };
    }
    const trace = checkAccess(state.world, actor, 'chmod', action.path, { cwd: state.cwd });
    if (!trace.allowed) {
      return {
        state: { ...state, lastTrace: trace },
        result: { ok: false, errno: trace.errno, message: trace.reason, trace },
      };
    }
    const nextWorld = cloneWorld(state.world);
    const target = getInode(nextWorld, trace.inode.id);
    const oldMode = target.mode;
    const newMode = applyMode(parsed.spec, target, state.umask);
    target.mode = newMode;

    const snap = captureSnapshot(state);
    const nextState = {
      ...state,
      world: nextWorld,
      history: pushSnapshot(state.history, snap),
      lastTrace: trace,
    };
    return {
      state: nextState,
      result: {
        ok: true,
        message: `Modus von "${trace.path}" geaendert: ${formatOctal4(oldMode)} (${formatModeString(target.type, oldMode)}) -> ${formatOctal4(newMode)} (${formatModeString(target.type, newMode)}).`,
        trace,
      },
    };
  }

  if (action.type === 'CHOWN') {
    const ownerName = action.ownerName || null;
    const groupName = action.groupName || null;

    let newOwner = null;
    if (ownerName !== null) {
      newOwner = getUserByName(state.world, ownerName);
      if (!newOwner) {
        return {
          state,
          result: { ok: false, errno: 'EINVAL', message: `Unbekannter Benutzer "${ownerName}".` },
        };
      }
    }
    let newGroup = null;
    if (groupName !== null) {
      newGroup = getGroupByName(state.world, groupName);
      if (!newGroup) {
        return {
          state,
          result: { ok: false, errno: 'EINVAL', message: `Unbekannte Gruppe "${groupName}".` },
        };
      }
    }

    if (newOwner === null && newGroup === null) {
      return {
        state,
        result: { ok: false, errno: 'EINVAL', message: 'Bitte Benutzer und/oder Gruppe angeben (z. B. anna:devs).' },
      };
    }

    const op = newOwner !== null ? 'chown' : 'chgrp';
    const trace = checkAccess(state.world, actor, op, action.path, {
      cwd: state.cwd,
      extra: newGroup ? { targetGid: newGroup.gid } : {},
    });
    if (!trace.allowed) {
      return {
        state: { ...state, lastTrace: trace },
        result: { ok: false, errno: trace.errno, message: trace.reason, trace },
      };
    }

    const nextWorld = cloneWorld(state.world);
    const target = getInode(nextWorld, trace.inode.id);
    if (newOwner !== null) target.ownerUid = newOwner.uid;
    if (newGroup !== null) target.groupGid = newGroup.gid;

    // Per Linux chown(2): on regular files, SUID is cleared if any exec bit is set,
    // and SGID is cleared ONLY if group-exec (0o010) is set (non-g+x SGID is preserved).
    let clearedSpecialNote = '';
    if (target.type === '-') {
      const clearSuid = Boolean((target.mode & SPECIAL_BITS.SUID) && (target.mode & 0o111));
      const clearSgid = Boolean((target.mode & SPECIAL_BITS.SGID) && (target.mode & 0o010));
      if (clearSuid) target.mode &= ~SPECIAL_BITS.SUID;
      if (clearSgid) target.mode &= ~SPECIAL_BITS.SGID;
      if (clearSuid || clearSgid) {
        const which = [clearSuid ? 'SUID' : null, clearSgid ? 'SGID' : null].filter(Boolean).join('/');
        clearedSpecialNote = ` (Hinweis nach chown(2): ${which} wurde beim Eigentuemer-/Gruppenwechsel aus Sicherheitsgruenden geloescht!)`;
      }
    }

    const finalOwner = getUserByUid(nextWorld, target.ownerUid)?.name ?? target.ownerUid;
    const finalGroup = getGroupByGid(nextWorld, target.groupGid)?.name ?? target.groupGid;

    const snap = captureSnapshot(state);
    const nextState = {
      ...state,
      world: nextWorld,
      history: pushSnapshot(state.history, snap),
      lastTrace: trace,
    };
    return {
      state: nextState,
      result: {
        ok: true,
        message: `Eigentum von "${trace.path}" gesetzt auf ${finalOwner}:${finalGroup}.${clearedSpecialNote}`,
        trace,
      },
    };
  }

  if (action.type === 'CHGRP') {
    return dispatch(state, {
      type: 'CHOWN',
      path: action.path,
      ownerName: null,
      groupName: action.groupName,
    });
  }

  if (action.type === 'TOUCH') {
    const parentTrace = checkAccess(state.world, actor, 'create', action.path, { cwd: state.cwd });
    if (parentTrace.errno === 'ENOTDIR') {
      return {
        state: { ...state, lastTrace: parentTrace },
        result: { ok: false, errno: parentTrace.errno, message: parentTrace.reason, trace: parentTrace },
      };
    }

    // If entry already exists, touch follows symlinks and checks owner or write on resolved target
    if (parentTrace.inode) {
      const resolved = resolvePath(state.world, actor, action.path, {
        cwd: state.cwd,
        followFinalSymlink: true,
      });
      if (!resolved.ok) {
        return {
          state: { ...state, lastTrace: resolved },
          result: { ok: false, errno: resolved.errno, message: `touch verweigert: ${resolved.reason}`, trace: resolved },
        };
      }
      const existing = resolved.inode;
      const isOwnerOrRoot = actor.uid === 0 || actor.uid === existing.ownerUid;
      const writeTrace = isOwnerOrRoot
        ? null
        : checkAccess(state.world, actor, 'write', resolved.canonicalPath, { cwd: state.cwd });
      const canTouchExisting = isOwnerOrRoot || Boolean(writeTrace && writeTrace.allowed);
      if (!canTouchExisting) {
        return {
          state: { ...state, lastTrace: writeTrace },
          result: { ok: false, errno: 'EACCES', message: `touch verweigert: ${writeTrace.reason}`, trace: writeTrace },
        };
      }
      const nextWorld = cloneWorld(state.world);
      const target = getInode(nextWorld, existing.id);
      target.mtime = 'Nov 23 13:45';
      const touchTrace = writeTrace ?? {
        allowed: true,
        errno: null,
        operation: 'touch',
        path: resolved.canonicalPath,
        inode: existing,
        reason: `${actor.name} darf den Zeitstempel der vorhandenen Datei "${resolved.canonicalPath}" aktualisieren (${actor.uid === 0 ? 'root' : 'Eigentuemer'}).`,
        steps: resolved.steps,
      };
      const snap = captureSnapshot(state);
      return {
        state: {
          ...state,
          world: nextWorld,
          history: pushSnapshot(state.history, snap),
          lastTrace: touchTrace,
        },
        result: {
          ok: true,
          message: `Zeitstempel von "${resolved.canonicalPath}" aktualisiert (Modus bleibt unveraendert ${formatOctal4(target.mode)}).`,
          trace: touchTrace,
        },
      };
    }

    // Creating a new file
    if (!parentTrace.allowed) {
      return {
        state: { ...state, lastTrace: parentTrace },
        result: { ok: false, errno: parentTrace.errno, message: parentTrace.reason, trace: parentTrace },
      };
    }
    if (!isValidEntryName(parentTrace.entryName)) {
      return {
        state,
        result: { ok: false, errno: 'EINVAL', message: `Ungueltiger Dateiname "${parentTrace.entryName}".` },
      };
    }
    if (countInodes(state.world) >= MAX_INODES) {
      return {
        state,
        result: { ok: false, errno: 'ENOSPC', message: `Maximale Knotenzahl (${MAX_INODES}) erreicht.` },
      };
    }

    const nextWorld = cloneWorld(state.world);
    const parent = getInode(nextWorld, parentTrace.parentInode.id);
    const cm = creationMode(0o666, state.umask, { parentInode: parent, isDir: false });
    const groupGid = cm.inheritedGroupGid ?? actor.primaryGid;
    const newFile = createInode(nextWorld, {
      type: '-',
      ownerUid: actor.uid,
      groupGid,
      mode: cm.finalMode,
      content: '',
      mtime: 'Nov 23 13:45',
      note: `Erstellt von ${actor.name} mit umask ${cm.umaskOctal}`,
    });
    attachEntry(nextWorld, parent.id, parentTrace.entryName, newFile);

    const groupName = getGroupByGid(nextWorld, groupGid)?.name ?? groupGid;
    const sgidNote = cm.inheritedGroupGid !== null ? ` (Gruppe "${groupName}" durch Verzeichnis-SGID geerbt!)` : '';
    const snap = captureSnapshot(state);
    return {
      state: {
        ...state,
        world: nextWorld,
        selectedPath: parentTrace.path,
        history: pushSnapshot(state.history, snap),
        lastTrace: parentTrace,
      },
      result: {
        ok: true,
        message: `Datei "${parentTrace.path}" angelegt: ${formatModeString('-', newFile.mode)} (${formatOctal4(newFile.mode)}), ${actor.name}:${groupName} [0666 & ~${cm.umaskOctal}].${sgidNote}`,
        trace: parentTrace,
      },
    };
  }

  if (action.type === 'MKDIR') {
    const parentTrace = checkAccess(state.world, actor, 'mkdir', action.path, { cwd: state.cwd });
    if (parentTrace.inode) {
      return {
        state,
        result: { ok: false, errno: 'EEXIST', message: `"${parentTrace.path}" existiert bereits.` },
      };
    }
    if (!parentTrace.allowed) {
      return {
        state: { ...state, lastTrace: parentTrace },
        result: { ok: false, errno: parentTrace.errno, message: parentTrace.reason, trace: parentTrace },
      };
    }
    if (!isValidEntryName(parentTrace.entryName)) {
      return {
        state,
        result: { ok: false, errno: 'EINVAL', message: `Ungueltiger Ordnername "${parentTrace.entryName}".` },
      };
    }
    if (countInodes(state.world) >= MAX_INODES) {
      return {
        state,
        result: { ok: false, errno: 'ENOSPC', message: `Maximale Knotenzahl (${MAX_INODES}) erreicht.` },
      };
    }

    const nextWorld = cloneWorld(state.world);
    const parent = getInode(nextWorld, parentTrace.parentInode.id);
    const cm = creationMode(0o777, state.umask, { parentInode: parent, isDir: true });
    const groupGid = cm.inheritedGroupGid ?? actor.primaryGid;
    const newDir = createInode(nextWorld, {
      type: 'd',
      ownerUid: actor.uid,
      groupGid,
      mode: cm.finalMode,
      mtime: 'Nov 23 13:45',
      note: `Verzeichnis erstellt von ${actor.name} mit umask ${cm.umaskOctal}`,
    });
    attachEntry(nextWorld, parent.id, parentTrace.entryName, newDir);

    const groupName = getGroupByGid(nextWorld, groupGid)?.name ?? groupGid;
    const sgidNote = cm.inheritedSgid ? ` (Gruppe "${groupName}" & SGID-Bit vom Elternordner geerbt!)` : '';
    const snap = captureSnapshot(state);
    return {
      state: {
        ...state,
        world: nextWorld,
        selectedPath: parentTrace.path,
        history: pushSnapshot(state.history, snap),
        lastTrace: parentTrace,
      },
      result: {
        ok: true,
        message: `Ordner "${parentTrace.path}" angelegt: ${formatModeString('d', newDir.mode)} (${formatOctal4(newDir.mode)}), ${actor.name}:${groupName} [0777 & ~${cm.umaskOctal}].${sgidNote}`,
        trace: parentTrace,
      },
    };
  }

  if (action.type === 'RM') {
    const trace = checkAccess(state.world, actor, 'delete', action.path, { cwd: state.cwd });
    if (!trace.allowed) {
      return {
        state: { ...state, lastTrace: trace },
        result: { ok: false, errno: trace.errno, message: trace.reason, trace },
      };
    }
    const nextWorld = cloneWorld(state.world);
    const parent = getInode(nextWorld, trace.parentInode.id);
    const removedId = parent.children[trace.entryName];
    const removedWasLink = trace.inode.type === 'l';
    delete parent.children[trace.entryName];
    if (!isInodeReferenced(nextWorld, removedId)) {
      delete nextWorld.inodes[String(removedId)];
    }

    const snap = captureSnapshot(state);
    const nextSelected = state.selectedPath === trace.path ? trace.parentPath : state.selectedPath;
    const linkNote = removedWasLink ? ' (Nur der Symlink wurde entfernt – die Zieldatei bleibt erhalten!)' : '';
    return {
      state: {
        ...state,
        world: nextWorld,
        selectedPath: nextSelected,
        history: pushSnapshot(state.history, snap),
        lastTrace: trace,
      },
      result: {
        ok: true,
        message: `"${trace.path}" geloescht.${linkNote}`,
        trace,
      },
    };
  }

  if (action.type === 'CAT') {
    const trace = checkAccess(state.world, actor, 'read', action.path, { cwd: state.cwd });
    if (!trace.allowed) {
      return {
        state: { ...state, lastTrace: trace },
        result: { ok: false, errno: trace.errno, message: trace.reason, trace },
      };
    }
    return {
      state: { ...state, lastTrace: trace },
      result: {
        ok: true,
        output: trace.inode.content ?? '',
        message: `Datei "${trace.path}" gelesen.`,
        trace,
      },
    };
  }

  if (action.type === 'EXEC') {
    const trace = checkAccess(state.world, actor, 'execute', action.path, { cwd: state.cwd });
    if (!trace.allowed) {
      return {
        state: { ...state, lastTrace: trace },
        result: { ok: false, errno: trace.errno, message: trace.reason, trace },
      };
    }
    const baseOut = trace.inode.execOutput
      ?? `[Simuliert] "${trace.path}" erfolgreich ausgefuehrt.`;
    const out = `${baseOut} (${trace.execIdentityNote})`;
    return {
      state: { ...state, lastTrace: trace },
      result: {
        ok: true,
        output: out,
        message: `Programm "${trace.path}" ausgefuehrt.`,
        trace,
      },
    };
  }

  if (action.type === 'LS') {
    const targetPath = action.path || state.cwd;
    // Per POSIX ls -l: when target is a symlink without trailing slash, ls -l shows the symlink itself!
    if (action.long && action.path && !action.path.endsWith('/')) {
      const lstatRes = resolvePath(state.world, actor, targetPath, {
        cwd: state.cwd,
        followFinalSymlink: false,
      });
      if (lstatRes.ok && lstatRes.inode && lstatRes.inode.type === 'l') {
        const line = buildLslAnatomy(state.world, lstatRes.inode, lstatRes.entryName).fullLine;
        return {
          state: { ...state, lastTrace: lstatRes },
          result: { ok: true, output: line, message: `Symlink "${lstatRes.canonicalPath}" angezeigt.`, trace: lstatRes },
        };
      }
    }

    // Check if target is a single file or a directory
    const probe = checkAccess(state.world, actor, action.long ? 'list_long' : 'list', targetPath, { cwd: state.cwd });
    if (!probe.allowed && probe.errno === 'ENOTDIR' && probe.inode) {
      // Single file ls -l
      const name = probe.path.split('/').filter(Boolean).pop() || probe.path;
      const line = action.long
        ? buildLslAnatomy(state.world, probe.inode, name).fullLine
        : name;
      return {
        state: { ...state, lastTrace: probe },
        result: { ok: true, output: line, message: `Eintrag "${probe.path}" angezeigt.`, trace: probe },
      };
    }
    if (!probe.allowed) {
      return {
        state: { ...state, lastTrace: probe },
        result: { ok: false, errno: probe.errno, message: probe.reason, trace: probe },
      };
    }

    const dir = probe.inode;
    const names = Object.keys(dir.children || {})
      .filter((n) => action.all || !n.startsWith('.'))
      .sort((a, b) => a.localeCompare(b));

    if (!action.long) {
      return {
        state: { ...state, lastTrace: probe },
        result: {
          ok: true,
          output: names.length ? names.join('  ') : '(leeres Verzeichnis)',
          message: `Inhalt von "${probe.path}" aufgelistet.`,
          trace: probe,
        },
      };
    }

    if (!probe.canStatChildren) {
      const lines = names.map((n) => `?????????? ? ?        ?           ? ?            ${n}`);
      return {
        state: { ...state, lastTrace: probe },
        result: {
          ok: true,
          output: lines.join('\n') + '\nHinweis: r erlaubt die Namensliste, aber ohne x am Ordner sind keine Metadaten (stat) abrufbar!',
          message: probe.reason,
          trace: probe,
        },
      };
    }

    const lines = names.map((n) => {
      const child = getInode(state.world, dir.children[n]);
      return buildLslAnatomy(state.world, child, n).fullLine;
    });
    return {
      state: { ...state, lastTrace: probe },
      result: {
        ok: true,
        output: lines.length ? lines.join('\n') : '(leeres Verzeichnis)',
        message: `Detailansicht (ls -l) von "${probe.path}".`,
        trace: probe,
      },
    };
  }

  return {
    state,
    result: { ok: false, errno: 'EINVAL', message: `Unbekannte Aktion "${action.type}".` },
  };
}

export function createStore(initialState = createInitialState()) {
  let current = initialState;
  const listeners = new Set();
  return {
    getState() {
      return current;
    },
    dispatch(action) {
      const out = dispatch(current, action);
      current = out.state;
      for (const fn of listeners) {
        fn(current, action, out.result);
      }
      return out;
    },
    replaceState(nextState, meta = { type: 'SYNC' }, result = { ok: true }) {
      current = nextState;
      for (const fn of listeners) {
        fn(current, meta, result);
      }
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}

export function listAllPaths(world) {
  const results = [];
  function walk(inodeId, path) {
    const node = getInode(world, inodeId);
    if (!node) return;
    results.push({ path, inode: node });
    if (node.type === 'd' && node.children) {
      const sortedNames = Object.keys(node.children).sort((a, b) => a.localeCompare(b));
      for (const name of sortedNames) {
        const childPath = path === '/' ? `/${name}` : `${path}/${name}`;
        walk(node.children[name], childPath);
      }
    }
  }
  walk(world.rootId, '/');
  return results;
}

export { getCanonicalPath };
