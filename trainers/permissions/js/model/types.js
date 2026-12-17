export const MAX_NAME_LENGTH = 64;
export const MAX_PATH_DEPTH = 32;
export const MAX_INODES = 200;
export const MAX_SYMLINK_HOPS = 40;
export const MAX_COMMAND_LENGTH = 256;

export const MODE_MASK = 0o7777;
export const PERM_MASK = 0o0777;

export const SPECIAL_BITS = Object.freeze({
  SUID: 0o4000,
  SGID: 0o2000,
  STICKY: 0o1000,
});

export const VALID_TYPES = new Set(['-', 'd', 'l']);

export function cloneWorld(world) {
  return structuredClone(world);
}

export function getUserByUid(world, uid) {
  return world.users[String(uid)] ?? null;
}

export function getUserByName(world, name) {
  for (const user of Object.values(world.users)) {
    if (user.name === name) {
      return user;
    }
  }
  return null;
}

export function getGroupByGid(world, gid) {
  return world.groups[String(gid)] ?? null;
}

export function getGroupByName(world, name) {
  for (const group of Object.values(world.groups)) {
    if (group.name === name) {
      return group;
    }
  }
  return null;
}

export function getUserGids(user) {
  if (!user) return [];
  const seen = new Set([user.primaryGid]);
  const result = [user.primaryGid];
  for (const gid of user.supplementaryGids || []) {
    if (!seen.has(gid)) {
      seen.add(gid);
      result.push(gid);
    }
  }
  return result;
}

export function isUserInGroup(user, gid) {
  if (!user) return false;
  if (user.primaryGid === gid) return true;
  return Array.isArray(user.supplementaryGids) && user.supplementaryGids.includes(gid);
}

export function isValidEntryName(name) {
  if (typeof name !== 'string') return false;
  if (name.length === 0 || name.length > MAX_NAME_LENGTH) return false;
  if (name === '.' || name === '..') return false;
  if (name.includes('/') || name.includes('\0')) return false;
  return true;
}

export function getInode(world, inodeId) {
  return world.inodes[String(inodeId)] ?? null;
}

export function computeLinkCount(world, inodeId) {
  const inode = getInode(world, inodeId);
  if (!inode) return 0;
  if (inode.type !== 'd') return 1;
  let subdirs = 0;
  for (const childId of Object.values(inode.children || {})) {
    const child = getInode(world, childId);
    if (child && child.type === 'd') {
      subdirs += 1;
    }
  }
  return 2 + subdirs;
}

export function countInodes(world) {
  return Object.keys(world.inodes).length;
}
