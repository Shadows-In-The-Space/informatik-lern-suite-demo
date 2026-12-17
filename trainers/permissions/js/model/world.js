import {
  MAX_INODES,
  MODE_MASK,
  VALID_TYPES,
  countInodes,
  getInode,
  isValidEntryName,
} from './types.js';

export const DEFAULT_MTIME = 'Nov 23 10:00';

export function createInode(world, {
  type = '-',
  ownerUid = 0,
  groupGid = 0,
  mode = 0o644,
  content = '',
  target = null,
  execOutput = null,
  mtime = DEFAULT_MTIME,
  size = null,
  note = '',
}) {
  if (!VALID_TYPES.has(type)) {
    throw new Error(`Ungueltiger Inode-Typ: ${type}`);
  }
  if (countInodes(world) >= MAX_INODES) {
    throw new Error(`Maximale Knotenzahl (${MAX_INODES}) erreicht.`);
  }
  const id = world.nextInodeId;
  world.nextInodeId += 1;
  const computedSize = size !== null
    ? size
    : type === 'd'
      ? 4096
      : type === 'l'
        ? (target ? target.length : 0)
        : content.length;

  const inode = {
    id,
    type,
    ownerUid,
    groupGid,
    mode: mode & MODE_MASK,
    size: computedSize,
    mtime,
    note,
  };
  if (type === 'd') {
    inode.children = {};
    inode.parentId = id;
  } else if (type === '-') {
    inode.content = content;
    if (execOutput !== null) {
      inode.execOutput = execOutput;
    }
  } else if (type === 'l') {
    inode.target = target ?? '';
  }
  world.inodes[String(id)] = inode;
  return inode;
}

export function attachEntry(world, parentId, name, inode) {
  if (!isValidEntryName(name)) {
    throw new Error(`Ungueltiger Eintragsname: ${name}`);
  }
  const parent = getInode(world, parentId);
  if (!parent || parent.type !== 'd') {
    throw new Error(`Elternknoten ${parentId} ist kein Verzeichnis.`);
  }
  parent.children[name] = inode.id;
  if (inode.type === 'd') {
    inode.parentId = parent.id;
  }
  return inode;
}

export function addPathNode(world, parentId, name, opts) {
  const inode = createInode(world, opts);
  return attachEntry(world, parentId, name, inode);
}

export function findInodeBySimplePath(world, absPath) {
  if (absPath === '/') return getInode(world, world.rootId);
  const parts = absPath.split('/').filter(Boolean);
  let current = getInode(world, world.rootId);
  for (const part of parts) {
    if (!current || current.type !== 'd' || !current.children) return null;
    if (!Object.hasOwn(current.children, part)) return null;
    current = getInode(world, current.children[part]);
  }
  return current;
}

export function createCourseWorld() {
  const world = {
    nextInodeId: 1,
    rootId: 1,
    users: {
      '0': {
        uid: 0,
        name: 'root',
        primaryGid: 0,
        supplementaryGids: [],
        home: '/root',
        role: 'Systemadministrator (volle Rechte; Gruppe admins allein reicht nicht)',
      },
      '33': {
        uid: 33,
        name: 'www-data',
        primaryGid: 33,
        supplementaryGids: [],
        home: '/var/www',
        role: 'Webserver-Dienstkonto (liest fertige Website)',
      },
      '1000': {
        uid: 1000,
        name: 'anna',
        primaryGid: 1000,
        supplementaryGids: [2000, 2001],
        home: '/home/anna',
        role: 'Redaktion & Admin-Skripte (Gruppen: anna, devs, admins)',
      },
      '1001': {
        uid: 1001,
        name: 'ben',
        primaryGid: 1001,
        supplementaryGids: [2000],
        home: '/home/ben',
        role: 'Redaktion (Gruppen: ben, devs)',
      },
      '1002': {
        uid: 1002,
        name: 'gast',
        primaryGid: 1002,
        supplementaryGids: [],
        home: '/home/gast',
        role: 'Externer Leser (darf nur freigegebene Texte lesen)',
      },
    },
    groups: {
      '0': { gid: 0, name: 'root' },
      '33': { gid: 33, name: 'www-data' },
      '1000': { gid: 1000, name: 'anna' },
      '1001': { gid: 1001, name: 'ben' },
      '1002': { gid: 1002, name: 'gast' },
      '2000': { gid: 2000, name: 'devs' },
      '2001': { gid: 2001, name: 'admins' },
    },
    inodes: {},
  };

  const root = createInode(world, {
    type: 'd',
    ownerUid: 0,
    groupGid: 0,
    mode: 0o755,
    note: 'Wurzelverzeichnis des virtuellen Kurs-Dateisystems',
  });
  world.rootId = root.id;

  const home = addPathNode(world, root.id, 'home', {
    type: 'd',
    ownerUid: 0,
    groupGid: 0,
    mode: 0o755,
    note: 'Heimatverzeichnisse der Benutzer',
  });

  const homeAnna = addPathNode(world, home.id, 'anna', {
    type: 'd',
    ownerUid: 1000,
    groupGid: 1000,
    mode: 0o700,
    note: 'Annas privates Home-Verzeichnis (nur Anna hat Zugriff)',
  });
  const annaSsh = addPathNode(world, homeAnna.id, '.ssh', {
    type: 'd',
    ownerUid: 1000,
    groupGid: 1000,
    mode: 0o700,
    note: 'Privater SSH-Ordner (700 Pflicht)',
  });
  addPathNode(world, annaSsh.id, 'id_ed25519', {
    type: '-',
    ownerUid: 1000,
    groupGid: 1000,
    mode: 0o600,
    content: '# Synthetischer Demo-SSH-Schluessel (nur Kurs-Metadaten, kein echter Key)\n',
    note: 'Privater SSH-Schluessel: muss 600 haben',
  });
  addPathNode(world, homeAnna.id, 'notiz.txt', {
    type: '-',
    ownerUid: 1000,
    groupGid: 2000,
    mode: 0o640,
    content: 'Redaktions-Notiz: Ausgabe 12 erscheint am Freitag.\n',
    note: 'Persoenliche Notiz in Annas privatem Home-Ordner',
  });

  addPathNode(world, home.id, 'ben', {
    type: 'd',
    ownerUid: 1001,
    groupGid: 1001,
    mode: 0o750,
    note: 'Bens Home-Verzeichnis',
  });
  addPathNode(world, home.id, 'gast', {
    type: 'd',
    ownerUid: 1002,
    groupGid: 1002,
    mode: 0o750,
    note: 'Home-Verzeichnis fuer gast',
  });

  const srv = addPathNode(world, root.id, 'srv', {
    type: 'd',
    ownerUid: 0,
    groupGid: 0,
    mode: 0o755,
    note: 'Dienst- und Projektverzeichnisse',
  });
  const projekt = addPathNode(world, srv.id, 'projekt', {
    type: 'd',
    ownerUid: 0,
    groupGid: 2000,
    mode: 0o2770,
    note: 'Geschlossener Teamordner der Redaktion (SGID 2770 vererbt Gruppe devs)',
  });
  addPathNode(world, projekt.id, 'entwurf.txt', {
    type: '-',
    ownerUid: 1000,
    groupGid: 2000,
    mode: 0o660,
    content: 'Titel: Linux-Dateirechte anschaulich erklaert (Arbeitsentwurf)\n',
    note: 'Gemeinsamer Entwurf: anna und ben (Gruppe devs) duerfen lesen & schreiben',
  });

  const freigabe = addPathNode(world, srv.id, 'freigabe', {
    type: 'd',
    ownerUid: 0,
    groupGid: 2000,
    mode: 0o2775,
    note: 'Freigabeordner: Team devs schreibt, Gaeste duerfen lesen/stoebern',
  });
  addPathNode(world, freigabe.id, 'ausgabe.txt', {
    type: '-',
    ownerUid: 1001,
    groupGid: 2000,
    mode: 0o664,
    content: 'Kurszeitung Ausgabe 11 - Offizielle freigegebene Fassung.\n',
    note: 'Freigegebener Text fuer alle lokalen Konten lesbar',
  });
  addPathNode(world, freigabe.id, 'aktuell.txt', {
    type: 'l',
    ownerUid: 1001,
    groupGid: 2000,
    mode: 0o777,
    target: 'ausgabe.txt',
    note: 'Symbolischer Link auf ausgabe.txt (Zugriffsrechte gelten immer am Ziel)',
  });

  const varDir = addPathNode(world, root.id, 'var', {
    type: 'd',
    ownerUid: 0,
    groupGid: 0,
    mode: 0o755,
    note: 'Variable System- und Webdaten',
  });
  const wwwDir = addPathNode(world, varDir.id, 'www', {
    type: 'd',
    ownerUid: 0,
    groupGid: 0,
    mode: 0o755,
    note: 'Webserver-Stammverzeichnis',
  });
  const htmlDir = addPathNode(world, wwwDir.id, 'html', {
    type: 'd',
    ownerUid: 0,
    groupGid: 0,
    mode: 0o755,
    note: 'Oeffentlicher Web-Ordner (nur root darf veroeffentlichen)',
  });
  addPathNode(world, htmlDir.id, 'index.html', {
    type: '-',
    ownerUid: 0,
    groupGid: 0,
    mode: 0o644,
    content: '<!doctype html><h1>Kurszeitung Online</h1>\n',
    note: 'Startseite: www-data darf lesen, aber nicht ueberschreiben',
  });

  const tmpDir = addPathNode(world, root.id, 'tmp', {
    type: 'd',
    ownerUid: 0,
    groupGid: 0,
    mode: 0o1777,
    note: 'Gemeinsamer Temp-Ordner: Sticky Bit (1777) schuetzt fremde Dateien vor Loeschen',
  });
  addPathNode(world, tmpDir.id, 'anna-cache.tmp', {
    type: '-',
    ownerUid: 1000,
    groupGid: 1000,
    mode: 0o600,
    content: 'Temporaerer Zwischenstand von Anna.\n',
    note: 'Annas temporaere Datei in /tmp',
  });

  const optDir = addPathNode(world, root.id, 'opt', {
    type: 'd',
    ownerUid: 0,
    groupGid: 0,
    mode: 0o755,
    note: 'Optionale Skripte und Werkzeuge',
  });
  const scriptsDir = addPathNode(world, optDir.id, 'scripts', {
    type: 'd',
    ownerUid: 0,
    groupGid: 2001,
    mode: 0o750,
    note: 'Admin-Skriptordner (Gruppe admins darf betreten, nur root darf aendern)',
  });
  addPathNode(world, scriptsDir.id, 'backup.sh', {
    type: '-',
    ownerUid: 0,
    groupGid: 2001,
    mode: 0o750,
    content: '#!/usr/bin/env bash\necho "[Backup OK] Kurszeitung gesichert."\n',
    execOutput: '[Backup OK] Kurszeitung erfolgreich gesichert.',
    note: 'Admin-Skript (#! Interpreter): anna (admins) darf starten, aber nicht manipulieren',
  });

  const usrDir = addPathNode(world, root.id, 'usr', {
    type: 'd',
    ownerUid: 0,
    groupGid: 0,
    mode: 0o755,
    note: 'Systemprogramme',
  });
  const binDir = addPathNode(world, usrDir.id, 'bin', {
    type: 'd',
    ownerUid: 0,
    groupGid: 0,
    mode: 0o755,
    note: 'Standard-Kommandos',
  });
  addPathNode(world, binDir.id, 'passwd', {
    type: '-',
    ownerUid: 0,
    groupGid: 0,
    mode: 0o4755,
    content: '<ELF-Binary simuliert: /usr/bin/passwd>\n',
    execOutput: 'passwd (ELF-Binary, simuliert): Passwort-Dialog gestartet.',
    note: 'Klassisches SUID-Binary (-rwsr-xr-x): ELF-Programm erhaelt Eigentuemer-Rechte',
  });

  return world;
}
