import { SPECIAL_BITS } from '../model/types.js';
import { formatOctal3, formatOctal4 } from './format.js';

export function parseUmask(text) {
  if (typeof text !== 'string') {
    return { ok: false, error: 'umask erwartet eine Oktalzahl wie 0022 oder 027.' };
  }
  const trimmed = text.trim();
  if (!/^[0-7]{1,4}$/.test(trimmed)) {
    return {
      ok: false,
      error: `Ungueltige umask "${trimmed}". Erlaubt sind 1 bis 4 Oktalziffern (0-7), z. B. 0022 oder 0027.`,
    };
  }
  const value = parseInt(trimmed, 8);
  if (value > 0o0777) {
    return {
      ok: false,
      error: `umask "${trimmed}" darf nur die 9 Basisbits (0000 bis 0777) maskieren.`,
    };
  }
  return { ok: true, value };
}

function toBin9(n) {
  const s = (n & 0o777).toString(2).padStart(9, '0');
  return `${s.slice(0, 3)} ${s.slice(3, 6)} ${s.slice(6, 9)}`;
}

export function creationMode(requested, umask, { parentInode = null, isDir = false } = {}) {
  const baseRequested = (requested !== undefined && requested !== null)
    ? (requested & 0o777)
    : (isDir ? 0o777 : 0o666);
  const cleanUmask = umask & 0o777;
  const invertedMask = (~cleanUmask) & 0o777;
  const masked = baseRequested & invertedMask;

  const parentHasSgid = Boolean(parentInode && parentInode.type === 'd' && (parentInode.mode & SPECIAL_BITS.SGID));
  const inheritedSgid = parentHasSgid && isDir;
  const finalMode = inheritedSgid ? (masked | SPECIAL_BITS.SGID) : masked;
  const inheritedGroupGid = parentHasSgid ? parentInode.groupGid : null;

  return {
    requested: baseRequested,
    umask: cleanUmask,
    invertedMask,
    masked,
    finalMode,
    inheritedSgid,
    inheritedGroupGid,
    requestedOctal: formatOctal3(baseRequested),
    umaskOctal: formatOctal4(cleanUmask),
    maskedOctal: formatOctal4(masked),
    finalOctal: formatOctal4(finalMode),
    requestedBin: toBin9(baseRequested),
    umaskBin: toBin9(cleanUmask),
    invertedBin: toBin9(invertedMask),
    resultBin: toBin9(masked),
  };
}
