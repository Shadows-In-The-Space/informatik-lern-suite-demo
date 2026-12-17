import {
  MAX_PATH_DEPTH,
  MAX_SYMLINK_HOPS,
  SPECIAL_BITS,
  getGroupByGid,
  getInode,
  getUserByUid,
  isUserInGroup,
} from '../model/types.js';
import { formatModeString, formatOctal4 } from '../mode/format.js';

export const BIT_R = 4;
export const BIT_W = 2;
export const BIT_X = 1;

export function formatBitMask(mask) {
  const parts = [];
  if (mask & BIT_R) parts.push('r');
  if (mask & BIT_W) parts.push('w');
  if (mask & BIT_X) parts.push('x');
  return parts.length ? parts.join('+') : '-';
}

export function formatTriplet(bits) {
  return `${(bits & BIT_R) ? 'r' : '-'}${(bits & BIT_W) ? 'w' : '-'}${(bits & BIT_X) ? 'x' : '-'}`;
}

export function selectPermissionClass(actor, inode) {
  if (actor.uid === 0) {
    return {
      matchedClass: 'root',
      matchedClassLabel: 'root (UID 0)',
      bits: 0o7,
      isRoot: true,
    };
  }
  if (actor.uid === inode.ownerUid) {
    return {
      matchedClass: 'owner',
      matchedClassLabel: 'Eigentuemer (u)',
      bits: (inode.mode >> 6) & 0o7,
      isRoot: false,
    };
  }
  if (isUserInGroup(actor, inode.groupGid)) {
    return {
      matchedClass: 'group',
      matchedClassLabel: 'Gruppe (g)',
      bits: (inode.mode >> 3) & 0o7,
      isRoot: false,
    };
  }
  return {
    matchedClass: 'other',
    matchedClassLabel: 'Andere (o)',
    bits: inode.mode & 0o7,
    isRoot: false,
  };
}

function makeStep(world, inode, pathLabel, rule, cls, requiredBits, allowed, reason, extra = {}) {
  const owner = getUserByUid(world, inode.ownerUid);
  const group = getGroupByGid(world, inode.groupGid);
  return {
    path: pathLabel,
    inodeId: inode.id,
    inodeType: inode.type,
    modeStr: formatModeString(inode.type, inode.mode),
    octal: formatOctal4(inode.mode),
    ownerName: owner ? owner.name : String(inode.ownerUid),
    groupName: group ? group.name : String(inode.groupGid),
    rule,
    matchedClass: cls.matchedClass,
    matchedClassLabel: cls.matchedClassLabel,
    requiredBits,
    requiredText: formatBitMask(requiredBits),
    presentBits: cls.bits,
    presentText: cls.isRoot ? 'rwx (root)' : formatTriplet(cls.bits),
    allowed,
    reason,
    ...extra,
  };
}

export function evaluateInodeBits(world, actor, inode, pathLabel, requiredBits, rule, { isExecRegularFile = false } = {}) {
  const cls = selectPermissionClass(actor, inode);
  const reqText = formatBitMask(requiredBits);

  if (cls.isRoot) {
    if (isExecRegularFile && (inode.mode & 0o111) === 0) {
      return makeStep(
        world,
        inode,
        pathLabel,
        rule,
        cls,
        requiredBits,
        false,
        `Auch root (UID 0) benoetigt fuer die direkte Ausfuehrung von "${pathLabel}" mindestens ein gesetztes x-Bit (u, g oder o).`
      );
    }
    return makeStep(
      world,
      inode,
      pathLabel,
      rule,
      cls,
      requiredBits,
      true,
      `root (UID 0) umgeht klassische Modus-Einschraenkungen fuer "${pathLabel}" (${rule}).`
    );
  }

  const allowed = (cls.bits & requiredBits) === requiredBits;
  const present = formatTriplet(cls.bits);

  if (allowed) {
    return makeStep(
      world,
      inode,
      pathLabel,
      rule,
      cls,
      requiredBits,
      true,
      `${actor.name} greift ueber ${cls.matchedClassLabel} (${present}) zu – benoetigtes Recht "${reqText}" ist gesetzt.`
    );
  }

  let extraHint = '';
  if (cls.matchedClass === 'owner' && isUserInGroup(actor, inode.groupGid)) {
    const groupBits = (inode.mode >> 3) & 0o7;
    if ((groupBits & requiredBits) === requiredBits) {
      extraHint = ' (Achtung: Eigentuemer-Klasse gewinnt immer – kein Rueckfall auf Gruppenrechte!)';
    }
  } else if (cls.matchedClass === 'owner' || cls.matchedClass === 'group') {
    const otherBits = inode.mode & 0o7;
    if ((otherBits & requiredBits) === requiredBits) {
      extraHint = ' (Achtung: Erste passende Klasse zaehlt – kein Rueckfall auf Andere!)';
    }
  }

  return makeStep(
    world,
    inode,
    pathLabel,
    rule,
    cls,
    requiredBits,
    false,
    `${actor.name} erhaelt ueber ${cls.matchedClassLabel} (${present}) kein "${reqText}" an "${pathLabel}".${extraHint}`
  );
}

export function getCanonicalPath(world, inodeId) {
  const inode = getInode(world, inodeId);
  if (!inode) return '/';
  if (inode.id === world.rootId) return '/';

  const parts = [];
  let currId = inode.id;
  let guard = 0;
  while (currId !== world.rootId && guard < MAX_PATH_DEPTH + 4) {
    guard += 1;
    const curr = getInode(world, currId);
    if (!curr) break;
    let foundName = null;
    let parentId = null;

    if (curr.type === 'd' && curr.parentId) {
      const parent = getInode(world, curr.parentId);
      if (parent && parent.children) {
        for (const [name, cid] of Object.entries(parent.children)) {
          if (cid === currId) {
            foundName = name;
            parentId = parent.id;
            break;
          }
        }
      }
    } else {
      // Search directories for parent
      for (const candidate of Object.values(world.inodes)) {
        if (candidate.type === 'd' && candidate.children) {
          for (const [name, cid] of Object.entries(candidate.children)) {
            if (cid === currId) {
              foundName = name;
              parentId = candidate.id;
              break;
            }
          }
          if (foundName !== null) break;
        }
      }
    }

    if (foundName === null || parentId === null) break;
    parts.unshift(foundName);
    currId = parentId;
  }

  return '/' + parts.join('/');
}

function findDirByAbsoluteNoCheck(world, absPath) {
  if (!absPath || absPath === '/') return getInode(world, world.rootId);
  const parts = absPath.split('/').filter(Boolean);
  let curr = getInode(world, world.rootId);
  for (const part of parts) {
    if (!curr || curr.type !== 'd' || !curr.children) return null;
    if (!Object.hasOwn(curr.children, part)) return null;
    curr = getInode(world, curr.children[part]);
  }
  return curr && curr.type === 'd' ? curr : null;
}

function joinPathDisplay(base, segment) {
  if (base === '/') return `/${segment}`;
  return `${base}/${segment}`;
}

export function resolvePath(world, actor, rawPath, {
  cwd = '/',
  followFinalSymlink = true,
  resolveParentOnly = false,
} = {}) {
  const steps = [];
  if (typeof rawPath !== 'string' || rawPath.trim().length === 0) {
    return { ok: false, errno: 'ENOENT', reason: 'Kein Pfad angegeben.', steps };
  }

  const trimmed = rawPath.trim();
  const isAbs = trimmed.startsWith('/');
  const trailingSlash = trimmed.length > 1 && trimmed.endsWith('/');
  const initialSegments = trimmed.split('/').filter((s) => s.length > 0);

  if (initialSegments.length > MAX_PATH_DEPTH) {
    return {
      ok: false,
      errno: 'ENAMETOOLONG',
      reason: `Pfad ueberschreitet die maximale Tiefe (${MAX_PATH_DEPTH}).`,
      steps,
    };
  }

  let currentDir = isAbs ? getInode(world, world.rootId) : findDirByAbsoluteNoCheck(world, cwd);
  if (!currentDir) {
    currentDir = getInode(world, world.rootId);
  }
  let currentPath = getCanonicalPath(world, currentDir.id);

  // Special case: root "/" itself
  if (initialSegments.length === 0) {
    if (resolveParentOnly) {
      return {
        ok: false,
        errno: 'EISDIR',
        reason: 'Das Wurzelverzeichnis "/" kann nicht als Zieldatei angelegt oder geloescht werden.',
        steps,
      };
    }
    return {
      ok: true,
      inode: currentDir,
      canonicalPath: currentPath,
      parentInode: currentDir,
      parentPath: currentPath,
      entryName: '/',
      steps,
    };
  }

  const queue = [...initialSegments];
  let symlinkHops = 0;

  while (queue.length > 0) {
    const seg = queue.shift();
    const isLast = queue.length === 0;

    if (currentDir.type !== 'd') {
      return {
        ok: false,
        errno: 'ENOTDIR',
        reason: `"${currentPath}" ist kein Verzeichnis.`,
        steps,
      };
    }

    // POSIX: Must check 'x' (search/traverse) on currentDir BEFORE resolving '.', '..' or any child!
    const traverseStep = evaluateInodeBits(
      world,
      actor,
      currentDir,
      currentPath,
      BIT_X,
      `Verzeichnis durchqueren (x) fuer "${seg}"`
    );
    steps.push(traverseStep);
    if (!traverseStep.allowed) {
      return {
        ok: false,
        errno: 'EACCES',
        reason: `Zugriff blockiert an "${currentPath}": ${traverseStep.reason}`,
        steps,
      };
    }

    if (seg === '.') {
      if (resolveParentOnly && isLast) {
        return {
          ok: false,
          errno: 'EINVAL',
          reason: '"." kann nicht direkt angelegt oder geloescht werden.',
          steps,
        };
      }
      continue;
    }

    if (seg === '..') {
      if (resolveParentOnly && isLast) {
        return {
          ok: false,
          errno: 'EINVAL',
          reason: '".." kann nicht direkt angelegt oder geloescht werden.',
          steps,
        };
      }
      const parentId = currentDir.parentId ?? world.rootId;
      currentDir = getInode(world, parentId) ?? getInode(world, world.rootId);
      currentPath = getCanonicalPath(world, currentDir.id);
      continue;
    }

    // If resolving parent only and this is the final segment: stop here!
    if (resolveParentOnly && isLast) {
      const existingId = currentDir.children && Object.hasOwn(currentDir.children, seg)
        ? currentDir.children[seg]
        : undefined;
      const existingInode = existingId !== undefined ? getInode(world, existingId) : null;
      return {
        ok: true,
        parentInode: currentDir,
        parentPath: currentPath,
        entryName: seg,
        inode: existingInode,
        trailingSlash,
        canonicalPath: joinPathDisplay(currentPath, seg),
        steps,
      };
    }

    if (!currentDir.children || !Object.hasOwn(currentDir.children, seg)) {
      return {
        ok: false,
        errno: 'ENOENT',
        reason: `"${joinPathDisplay(currentPath, seg)}" existiert nicht.`,
        steps,
      };
    }
    const childId = currentDir.children[seg];
    const child = getInode(world, childId);
    if (!child) {
      return {
        ok: false,
        errno: 'ENOENT',
        reason: `"${joinPathDisplay(currentPath, seg)}" verweist auf keinen gueltigen Inode.`,
        steps,
      };
    }
    const childPath = joinPathDisplay(currentPath, seg);

    if (child.type === 'l' && (!isLast || followFinalSymlink || trailingSlash)) {
      symlinkHops += 1;
      if (symlinkHops > MAX_SYMLINK_HOPS) {
        return {
          ok: false,
          errno: 'ELOOP',
          reason: `Zu viele symbolische Links (>${MAX_SYMLINK_HOPS}) bei "${childPath}" – Linkschleife erkannt (ELOOP).`,
          steps,
        };
      }
      const owner = getUserByUid(world, child.ownerUid);
      const group = getGroupByGid(world, child.groupGid);
      steps.push({
        path: childPath,
        inodeId: child.id,
        inodeType: 'l',
        modeStr: formatModeString('l', child.mode),
        octal: formatOctal4(child.mode),
        ownerName: owner ? owner.name : String(child.ownerUid),
        groupName: group ? group.name : String(child.groupGid),
        rule: `Symlink folgen -> "${child.target}"`,
        matchedClass: 'symlink',
        matchedClassLabel: 'Symlink (l)',
        requiredBits: 0,
        requiredText: '-',
        presentBits: 0o7,
        presentText: 'rwx',
        allowed: true,
        reason: `Symlink "${childPath}" zeigt auf "${child.target}" – Rechte werden am Ziel geprueft.`,
      });

      const targetText = child.target || '';
      const targetSegs = targetText.split('/').filter((s) => s.length > 0);
      if (targetText.startsWith('/')) {
        currentDir = getInode(world, world.rootId);
        currentPath = '/';
      }
      if (targetSegs.length + queue.length > MAX_PATH_DEPTH * 2) {
        return {
          ok: false,
          errno: 'ELOOP',
          reason: `Pfadexpansion durch Symlink ueberschreitet Sicherheitsgrenze.`,
          steps,
        };
      }
      queue.unshift(...targetSegs);
      continue;
    }

    if (isLast) {
      if (trailingSlash && child.type !== 'd') {
        return {
          ok: false,
          errno: 'ENOTDIR',
          reason: `"${childPath}" ist kein Verzeichnis.`,
          steps,
        };
      }
      return {
        ok: true,
        inode: child,
        canonicalPath: childPath,
        parentInode: currentDir,
        parentPath: currentPath,
        entryName: seg,
        steps,
      };
    }

    if (child.type !== 'd') {
      return {
        ok: false,
        errno: 'ENOTDIR',
        reason: `"${childPath}" ist kein Verzeichnis und kann nicht durchquert werden.`,
        steps,
      };
    }

    currentDir = child;
    currentPath = childPath;
  }

  // Reached if symlink resolved to "/" itself
  return {
    ok: true,
    inode: currentDir,
    canonicalPath: currentPath,
    parentInode: currentDir,
    parentPath: currentPath,
    entryName: '/',
    steps,
  };
}

export function checkAccess(world, actorOrUid, operation, rawPath, { cwd = '/', extra = {} } = {}) {
  const actor = typeof actorOrUid === 'object' && actorOrUid !== null
    ? actorOrUid
    : getUserByUid(world, actorOrUid);

  if (!actor) {
    return {
      allowed: false,
      errno: 'EINVAL',
      operation,
      path: rawPath,
      reason: 'Unbekanntes Benutzerkonto.',
      steps: [],
    };
  }

  // Parent-based operations: create, mkdir, delete
  if (operation === 'create' || operation === 'mkdir') {
    const res = resolvePath(world, actor, rawPath, { cwd, resolveParentOnly: true });
    if (!res.ok) {
      return {
        allowed: false,
        errno: res.errno,
        operation,
        path: rawPath,
        reason: res.reason,
        steps: res.steps,
      };
    }
    if (operation === 'create' && res.trailingSlash) {
      return {
        allowed: false,
        errno: 'ENOTDIR',
        operation,
        path: res.canonicalPath,
        reason: `Abschliessender Schraegstrich "/" bei "${rawPath}" ist fuer regulaere Dateien nicht zulaessig (ENOTDIR).`,
        steps: res.steps,
      };
    }
    const parentStep = evaluateInodeBits(
      world,
      actor,
      res.parentInode,
      res.parentPath,
      BIT_W | BIT_X,
      `Eintrag "${res.entryName}" im Elternordner anlegen (w+x)`
    );
    const steps = [...res.steps, parentStep];
    return {
      allowed: parentStep.allowed,
      errno: parentStep.allowed ? null : 'EACCES',
      operation,
      path: res.canonicalPath,
      parentInode: res.parentInode,
      parentPath: res.parentPath,
      entryName: res.entryName,
      inode: res.inode,
      trailingSlash: res.trailingSlash,
      reason: parentStep.allowed
        ? `${actor.name} darf "${res.entryName}" in "${res.parentPath}" anlegen.`
        : parentStep.reason,
      steps,
    };
  }

  if (operation === 'delete') {
    const res = resolvePath(world, actor, rawPath, { cwd, resolveParentOnly: true });
    if (!res.ok) {
      return {
        allowed: false,
        errno: res.errno,
        operation,
        path: rawPath,
        reason: res.reason,
        steps: res.steps,
      };
    }
    if (res.trailingSlash) {
      return {
        allowed: false,
        errno: 'ENOTDIR',
        operation,
        path: res.canonicalPath,
        reason: `rm auf "${rawPath}" nicht zulaessig: Abschliessender Schraegstrich "/" verlangt ein Verzeichnis (ENOTDIR/EISDIR).`,
        steps: res.steps,
      };
    }
    if (!res.inode) {
      return {
        allowed: false,
        errno: 'ENOENT',
        operation,
        path: res.canonicalPath,
        reason: `"${res.canonicalPath}" existiert nicht.`,
        steps: res.steps,
      };
    }
    if (res.inode.type === 'd' && !extra.allowDir) {
      return {
        allowed: false,
        errno: 'EISDIR',
        operation,
        path: res.canonicalPath,
        reason: `"${res.canonicalPath}" ist ein Verzeichnis (fuer Dateien/Links: rm).`,
        steps: res.steps,
      };
    }

    const parentStep = evaluateInodeBits(
      world,
      actor,
      res.parentInode,
      res.parentPath,
      BIT_W | BIT_X,
      `Eintrag "${res.entryName}" aus Elternordner entfernen (w+x am Ordner, nicht an der Datei!)`
    );
    const steps = [...res.steps, parentStep];
    if (!parentStep.allowed) {
      return {
        allowed: false,
        errno: 'EACCES',
        operation,
        path: res.canonicalPath,
        parentInode: res.parentInode,
        inode: res.inode,
        reason: parentStep.reason,
        steps,
      };
    }

    // Sticky Bit check on parent directory
    const hasSticky = Boolean(res.parentInode.mode & SPECIAL_BITS.STICKY);
    if (hasSticky) {
      const stickyAllowed = actor.uid === 0
        || actor.uid === res.parentInode.ownerUid
        || actor.uid === res.inode.ownerUid;
      const cls = selectPermissionClass(actor, res.parentInode);
      const targetOwner = getUserByUid(world, res.inode.ownerUid);
      const parentOwner = getUserByUid(world, res.parentInode.ownerUid);
      const stickyReason = stickyAllowed
        ? `Sticky Bit (+t) auf "${res.parentPath}" geprueft: ${actor.name} darf loeschen (${actor.uid === 0 ? 'root' : actor.uid === res.inode.ownerUid ? 'Dateieigentuemer' : 'Ordnereigentuemer'}).`
        : `Sticky Bit (+t) auf "${res.parentPath}" blockiert das Loeschen: "${res.entryName}" gehoert "${targetOwner?.name ?? res.inode.ownerUid}" (Ordner gehoert "${parentOwner?.name ?? res.parentInode.ownerUid}").`;
      steps.push(makeStep(
        world,
        res.parentInode,
        res.parentPath,
        'Sticky-Bit-Pruefung (1000 / +t)',
        cls,
        0,
        stickyAllowed,
        stickyReason
      ));
      if (!stickyAllowed) {
        return {
          allowed: false,
          errno: 'EPERM',
          operation,
          path: res.canonicalPath,
          parentInode: res.parentInode,
          inode: res.inode,
          reason: stickyReason,
          steps,
        };
      }
    }

    const fileReadOnlyNote = res.inode.type === '-' && (res.inode.mode & 0o222) === 0
      ? ' (Hinweis: Auch ohne Schreibrecht an der Datei erlaubt w+x am Elternordner ohne Sticky das Entfernen!)'
      : '';

    return {
      allowed: true,
      errno: null,
      operation,
      path: res.canonicalPath,
      parentInode: res.parentInode,
      parentPath: res.parentPath,
      entryName: res.entryName,
      inode: res.inode,
      reason: `${actor.name} darf "${res.entryName}" aus "${res.parentPath}" entfernen.${fileReadOnlyNote}`,
      steps,
    };
  }

  // Operations on resolved target
  const followFinal = operation !== 'lstat';
  const res = resolvePath(world, actor, rawPath, { cwd, followFinalSymlink: followFinal });
  if (!res.ok) {
    return {
      allowed: false,
      errno: res.errno,
      operation,
      path: rawPath,
      reason: res.reason,
      steps: res.steps,
    };
  }

  const target = res.inode;
  const steps = [...res.steps];

  if (operation === 'read') {
    if (target.type === 'd') {
      return {
        allowed: false,
        errno: 'EISDIR',
        operation,
        path: res.canonicalPath,
        inode: target,
        reason: `"${res.canonicalPath}" ist ein Verzeichnis – nutze "Auflisten (ls)" statt "Datei lesen (cat)".`,
        steps,
      };
    }
    const step = evaluateInodeBits(world, actor, target, res.canonicalPath, BIT_R, 'Dateiinhalt lesen (r)');
    steps.push(step);
    return {
      allowed: step.allowed,
      errno: step.allowed ? null : 'EACCES',
      operation,
      path: res.canonicalPath,
      inode: target,
      reason: step.reason,
      steps,
    };
  }

  if (operation === 'write') {
    if (target.type === 'd') {
      return {
        allowed: false,
        errno: 'EISDIR',
        operation,
        path: res.canonicalPath,
        inode: target,
        reason: `"${res.canonicalPath}" ist ein Verzeichnis – zum Anlegen/Loeschen von Eintraegen teste "Anlegen" oder "Loeschen".`,
        steps,
      };
    }
    const step = evaluateInodeBits(world, actor, target, res.canonicalPath, BIT_W, 'Dateiinhalt aendern (w)');
    steps.push(step);
    return {
      allowed: step.allowed,
      errno: step.allowed ? null : 'EACCES',
      operation,
      path: res.canonicalPath,
      inode: target,
      reason: step.reason,
      steps,
    };
  }

  if (operation === 'execute') {
    if (target.type !== '-') {
      return {
        allowed: false,
        errno: 'EACCES',
        operation,
        path: res.canonicalPath,
        inode: target,
        reason: `"${res.canonicalPath}" ist keine ausfuehrbare Datei (bei Ordnern bedeutet x: Betreten/cd).`,
        steps,
      };
    }
    const step = evaluateInodeBits(
      world,
      actor,
      target,
      res.canonicalPath,
      BIT_X,
      'Datei ausfuehren (x)',
      { isExecRegularFile: true }
    );
    const isScript = typeof target.content === 'string' && target.content.startsWith('#!');
    let effectiveUser = actor.name;
    let effectiveGroup = getGroupByGid(world, actor.primaryGid)?.name ?? String(actor.primaryGid);
    let execIdentityNote = `Effektive Identitaet: ${effectiveUser}:${effectiveGroup}`;

    if (step.allowed) {
      const hasSuid = Boolean(target.mode & SPECIAL_BITS.SUID);
      // Per execve(2): SGID only changes effective group when group execute bit (0o010) is also set!
      const hasEffectiveSgid = Boolean((target.mode & SPECIAL_BITS.SGID) && (target.mode & 0o010));
      if (isScript && (hasSuid || hasEffectiveSgid)) {
        execIdentityNote = `Linux ignoriert SUID/SGID bei #!-Skripten (execve) -> laeuft weiter als ${effectiveUser}:${effectiveGroup}`;
        step.reason += ` [${execIdentityNote}]`;
      } else if (hasSuid || hasEffectiveSgid) {
        const notes = [];
        if (hasSuid) {
          effectiveUser = getUserByUid(world, target.ownerUid)?.name ?? String(target.ownerUid);
          notes.push(`SUID aktiv -> effektiver Benutzer: ${effectiveUser}`);
        }
        if (hasEffectiveSgid) {
          effectiveGroup = getGroupByGid(world, target.groupGid)?.name ?? String(target.groupGid);
          notes.push(`SGID aktiv -> effektive Gruppe: ${effectiveGroup}`);
        }
        execIdentityNote = notes.join('; ');
        step.reason += ` [${execIdentityNote}]`;
      }
    }
    steps.push(step);
    return {
      allowed: step.allowed,
      errno: step.allowed ? null : 'EACCES',
      operation,
      path: res.canonicalPath,
      inode: target,
      effectiveUser,
      effectiveGroup,
      execIdentityNote,
      reason: step.reason,
      steps,
    };
  }

  if (operation === 'list' || operation === 'list_long') {
    if (target.type !== 'd') {
      return {
        allowed: false,
        errno: 'ENOTDIR',
        operation,
        path: res.canonicalPath,
        inode: target,
        reason: `"${res.canonicalPath}" ist kein Verzeichnis.`,
        steps,
      };
    }
    const rStep = evaluateInodeBits(world, actor, target, res.canonicalPath, BIT_R, 'Verzeichnisnamen auflisten (r)');
    steps.push(rStep);
    if (!rStep.allowed) {
      return {
        allowed: false,
        errno: 'EACCES',
        operation,
        path: res.canonicalPath,
        inode: target,
        canStatChildren: false,
        reason: rStep.reason,
        steps,
      };
    }
    const xStep = evaluateInodeBits(world, actor, target, res.canonicalPath, BIT_X, 'Metadaten der Eintraege lesen (x fuer ls -l)');
    if (operation === 'list_long') {
      steps.push(xStep);
    }
    return {
      allowed: true,
      errno: null,
      operation,
      path: res.canonicalPath,
      inode: target,
      canStatChildren: xStep.allowed,
      reason: xStep.allowed
        ? `${actor.name} darf "${res.canonicalPath}" auflisten (r) und Metadaten lesen (x).`
        : `${actor.name} darf Namen in "${res.canonicalPath}" sehen (r), aber wegen fehlendem x keine Details (ls -l) oder Dateien darin abrufen!`,
      steps,
    };
  }

  if (operation === 'enter') {
    if (target.type !== 'd') {
      return {
        allowed: false,
        errno: 'ENOTDIR',
        operation,
        path: res.canonicalPath,
        inode: target,
        reason: `"${res.canonicalPath}" ist kein Verzeichnis.`,
        steps,
      };
    }
    const step = evaluateInodeBits(world, actor, target, res.canonicalPath, BIT_X, 'Verzeichnis betreten / cd (x)');
    steps.push(step);
    return {
      allowed: step.allowed,
      errno: step.allowed ? null : 'EACCES',
      operation,
      path: res.canonicalPath,
      inode: target,
      reason: step.reason,
      steps,
    };
  }

  if (operation === 'chmod') {
    const allowed = actor.uid === 0 || actor.uid === target.ownerUid;
    const cls = selectPermissionClass(actor, target);
    const owner = getUserByUid(world, target.ownerUid);
    const reason = allowed
      ? `${actor.name} darf Rechte von "${res.canonicalPath}" aendern (${actor.uid === 0 ? 'root' : 'Eigentuemer'}).`
      : `Verweigert (EPERM): Nur Eigentuemer "${owner?.name ?? target.ownerUid}" oder root darf chmod auf "${res.canonicalPath}" ausfuehren.`;
    steps.push(makeStep(world, target, res.canonicalPath, 'Verwaltungsregel: chmod (Eigentuemer oder root)', cls, 0, allowed, reason));
    return {
      allowed,
      errno: allowed ? null : 'EPERM',
      operation,
      path: res.canonicalPath,
      inode: target,
      reason,
      steps,
    };
  }

  if (operation === 'chown') {
    const allowed = actor.uid === 0;
    const cls = selectPermissionClass(actor, target);
    const reason = allowed
      ? `root darf den Eigentuemer von "${res.canonicalPath}" aendern.`
      : `Verweigert (EPERM): Nur root darf den Eigentuemer (chown) von "${res.canonicalPath}" aendern.`;
    steps.push(makeStep(world, target, res.canonicalPath, 'Verwaltungsregel: chown (nur root)', cls, 0, allowed, reason));
    return {
      allowed,
      errno: allowed ? null : 'EPERM',
      operation,
      path: res.canonicalPath,
      inode: target,
      reason,
      steps,
    };
  }

  if (operation === 'chgrp') {
    const targetGid = extra.targetGid;
    const isOwner = actor.uid === target.ownerUid;
    const memberOfTarget = targetGid !== undefined ? isUserInGroup(actor, targetGid) : true;
    const allowed = actor.uid === 0 || (isOwner && memberOfTarget);
    const cls = selectPermissionClass(actor, target);
    const owner = getUserByUid(world, target.ownerUid);
    const targetGroup = targetGid !== undefined ? getGroupByGid(world, targetGid) : null;
    let reason;
    if (allowed) {
      reason = actor.uid === 0
        ? `root darf die Gruppe von "${res.canonicalPath}" frei aendern.`
        : `${actor.name} ist Eigentuemer und Mitglied der Zielgruppe "${targetGroup?.name ?? targetGid}" – chgrp erlaubt.`;
    } else if (!isOwner) {
      reason = `Verweigert (EPERM): Nur Eigentuemer "${owner?.name ?? target.ownerUid}" oder root darf chgrp ausfuehren.`;
    } else {
      reason = `Verweigert (EPERM): ${actor.name} ist kein Mitglied der Zielgruppe "${targetGroup?.name ?? targetGid}".`;
    }
    steps.push(makeStep(world, target, res.canonicalPath, 'Verwaltungsregel: chgrp (Eigentuemer + Zielgruppenmitglied oder root)', cls, 0, allowed, reason));
    return {
      allowed,
      errno: allowed ? null : 'EPERM',
      operation,
      path: res.canonicalPath,
      inode: target,
      reason,
      steps,
    };
  }

  return {
    allowed: false,
    errno: 'EINVAL',
    operation,
    path: res.canonicalPath,
    reason: `Unbekannte Operation "${operation}".`,
    steps,
  };
}
