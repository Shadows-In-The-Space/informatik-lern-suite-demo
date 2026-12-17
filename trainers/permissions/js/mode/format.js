import {
  MODE_MASK,
  SPECIAL_BITS,
  computeLinkCount,
  getGroupByGid,
  getUserByUid,
} from '../model/types.js';

export function formatModePermissions(mode) {
  const m = mode & MODE_MASK;
  const suid = Boolean(m & SPECIAL_BITS.SUID);
  const sgid = Boolean(m & SPECIAL_BITS.SGID);
  const sticky = Boolean(m & SPECIAL_BITS.STICKY);

  const uR = (m & 0o400) ? 'r' : '-';
  const uW = (m & 0o200) ? 'w' : '-';
  const uX = suid ? ((m & 0o100) ? 's' : 'S') : ((m & 0o100) ? 'x' : '-');

  const gR = (m & 0o040) ? 'r' : '-';
  const gW = (m & 0o020) ? 'w' : '-';
  const gX = sgid ? ((m & 0o010) ? 's' : 'S') : ((m & 0o010) ? 'x' : '-');

  const oR = (m & 0o004) ? 'r' : '-';
  const oW = (m & 0o002) ? 'w' : '-';
  const oX = sticky ? ((m & 0o001) ? 't' : 'T') : ((m & 0o001) ? 'x' : '-');

  return `${uR}${uW}${uX}${gR}${gW}${gX}${oR}${oW}${oX}`;
}

export function formatModeString(type, mode) {
  return `${type}${formatModePermissions(mode)}`;
}

export function formatOctal4(mode) {
  return (mode & MODE_MASK).toString(8).padStart(4, '0');
}

export function formatOctal3(mode) {
  return (mode & 0o0777).toString(8).padStart(3, '0');
}

export function formatOctalCompact(mode) {
  const m = mode & MODE_MASK;
  return (m & 0o7000) ? formatOctal4(m) : formatOctal3(m);
}

export function formatBinary(mode) {
  const m = mode & MODE_MASK;
  const special = ((m >> 9) & 0o7).toString(2).padStart(3, '0');
  const owner = ((m >> 6) & 0o7).toString(2).padStart(3, '0');
  const group = ((m >> 3) & 0o7).toString(2).padStart(3, '0');
  const other = (m & 0o7).toString(2).padStart(3, '0');
  return {
    special,
    owner,
    group,
    other,
    rwx: `${owner} ${group} ${other}`,
    full: `${special} ${owner} ${group} ${other}`,
  };
}

export function formatSymbolicAbsolute(mode) {
  const m = mode & MODE_MASK;
  const parts = [];

  const uBits = `${(m & 0o400) ? 'r' : ''}${(m & 0o200) ? 'w' : ''}${(m & 0o100) ? 'x' : ''}${(m & 0o4000) ? 's' : ''}`;
  const gBits = `${(m & 0o040) ? 'r' : ''}${(m & 0o020) ? 'w' : ''}${(m & 0o010) ? 'x' : ''}${(m & 0o2000) ? 's' : ''}`;
  const oBits = `${(m & 0o004) ? 'r' : ''}${(m & 0o002) ? 'w' : ''}${(m & 0o001) ? 'x' : ''}${(m & 0o1000) ? 't' : ''}`;

  parts.push(`u=${uBits}`);
  parts.push(`g=${gBits}`);
  parts.push(`o=${oBits}`);
  return parts.join(',');
}

export function decomposeModeBits(mode) {
  const m = mode & MODE_MASK;
  return {
    raw: m,
    suid: Boolean(m & SPECIAL_BITS.SUID),
    sgid: Boolean(m & SPECIAL_BITS.SGID),
    sticky: Boolean(m & SPECIAL_BITS.STICKY),
    specialOctal: (m >> 9) & 0o7,
    owner: {
      r: Boolean(m & 0o400),
      w: Boolean(m & 0o200),
      x: Boolean(m & 0o100),
      octal: (m >> 6) & 0o7,
    },
    group: {
      r: Boolean(m & 0o040),
      w: Boolean(m & 0o020),
      x: Boolean(m & 0o010),
      octal: (m >> 3) & 0o7,
    },
    other: {
      r: Boolean(m & 0o004),
      w: Boolean(m & 0o002),
      x: Boolean(m & 0o001),
      octal: m & 0o7,
    },
  };
}

export function explainTypeChar(type) {
  switch (type) {
    case '-':
      return { label: 'Regulaere Datei (-)', detail: 'Enthaelt Text, Daten oder ein Programm. r = lesen, w = aendern, x = ausfuehren.' };
    case 'd':
      return { label: 'Verzeichnis (d)', detail: 'Enthaelt Dateinamen. r = Namen auflisten, w = Eintraege anlegen/loeschen (mit x), x = betreten/durchqueren.' };
    case 'l':
      return { label: 'Symbolischer Link (l)', detail: 'Zeigt auf einen Zielpfad. Die Zugriffsrechte gelten beim Oeffnen immer fuer das Ziel, nicht fuer den Link.' };
    default:
      return { label: `Unbekannt (${type})`, detail: 'Dateityp-Zeichen.' };
  }
}

export function explainPermChar(index, ch, type) {
  const isDir = type === 'd';
  if (index === 0) {
    return explainTypeChar(ch);
  }
  const slot = index - 1; // 0..8
  const clsIdx = Math.floor(slot / 3); // 0=u, 1=g, 2=o
  const bitIdx = slot % 3; // 0=r, 1=w, 2=x/special
  const clsName = clsIdx === 0 ? 'Eigentuemer (u)' : clsIdx === 1 ? 'Gruppe (g)' : 'Andere (o)';

  if (bitIdx === 0) {
    if (ch === 'r') {
      return {
        label: `${clsName}: Lesen (r = 4)`,
        detail: isDir
          ? 'Darf die Namen der Eintraege im Ordner auflisten (ls).'
          : 'Darf den Inhalt der Datei lesen (z. B. cat).',
      };
    }
    return {
      label: `${clsName}: Kein Leserecht (-)`,
      detail: isDir ? 'Darf die Namensliste dieses Ordners nicht auslesen.' : 'Darf den Dateiinhalt nicht lesen.',
    };
  }

  if (bitIdx === 1) {
    if (ch === 'w') {
      return {
        label: `${clsName}: Schreiben (w = 2)`,
        detail: isDir
          ? 'Darf (zusammen mit x) Dateien/Ordner anlegen, umbenennen oder loeschen.'
          : 'Darf den Inhalt der Datei aendern oder ueberschreiben.',
      };
    }
    return {
      label: `${clsName}: Kein Schreibrecht (-)`,
      detail: isDir ? 'Darf in diesem Ordner keine Eintraege anlegen oder entfernen.' : 'Darf den Dateiinhalt nicht veraendern.',
    };
  }

  // bitIdx === 2
  if (ch === 'x') {
    return {
      label: `${clsName}: Ausfuehren / Durchqueren (x = 1)`,
      detail: isDir
        ? 'Darf den Ordner betreten (cd) und bekannte Eintraege darin nachschlagen (stat/Pfad-Durchgang).'
        : 'Darf die Datei direkt als Programm oder Skript ausfuehren (./skript).',
    };
  }
  if (ch === 's') {
    if (clsIdx === 0) {
      return {
        label: 'SUID + x (s = 4000 + 100)',
        detail: 'Ausfuehrbares Programm laeuft mit effektiver Benutzer-ID des Dateieigentuemers (Vorsicht bei Sicherheitsluecken!).',
      };
    }
    return {
      label: 'SGID + x (s = 2000 + 010)',
      detail: isDir
        ? 'Verzeichnis-SGID: Neue Dateien/Ordner erben automatisch die Verzeichnisgruppe; Unterordner erben auch SGID.'
        : 'Ausfuehrbares Programm laeuft mit effektiver Gruppen-ID der Datei.',
    };
  }
  if (ch === 'S') {
    if (clsIdx === 0) {
      return {
        label: 'SUID ohne x (S = 4000, u-x)',
        detail: 'Grosses S warnt: SUID ist gesetzt, aber das Eigentuemer-Ausfuehrungsrecht (x) fehlt!',
      };
    }
    return {
      label: 'SGID ohne x (S = 2000, g-x)',
      detail: 'Grosses S warnt: SGID ist gesetzt, aber das Gruppen-Ausfuehrungsrecht (x) fehlt.',
    };
  }
  if (ch === 't') {
    return {
      label: 'Sticky Bit + x (t = 1000 + 001)',
      detail: isDir
        ? 'Loeschschutz im geteilten Ordner: Eintraege darf nur loeschen, wem die Datei oder der Ordner gehoert (oder root).'
        : 'Sticky Bit gesetzt (auf regulaeren Dateien unter modernem Linux wirkungslos).',
    };
  }
  if (ch === 'T') {
    return {
      label: 'Sticky Bit ohne o+x (T = 1000, o-x)',
      detail: 'Grosses T warnt: Sticky Bit ist gesetzt, aber fuer Andere (o) fehlt das x-Bit.',
    };
  }
  return {
    label: `${clsName}: Kein x-Recht (-)`,
    detail: isDir
      ? 'Darf diesen Ordner NICHT betreten oder durchqueren – blockiert auch alle Pfade darunter!'
      : 'Darf die Datei nicht direkt ausfuehren.',
  };
}

export function buildLslAnatomy(world, inode, displayName) {
  const modeStr = formatModeString(inode.type, inode.mode);
  const owner = getUserByUid(world, inode.ownerUid);
  const group = getGroupByGid(world, inode.groupGid);
  const ownerName = owner ? owner.name : String(inode.ownerUid);
  const groupName = group ? group.name : String(inode.groupGid);
  const links = computeLinkCount(world, inode.id);
  const nameText = inode.type === 'l' ? `${displayName} -> ${inode.target}` : displayName;

  const chars = [...modeStr].map((ch, idx) => {
    const zone = idx === 0
      ? 'type'
      : idx <= 3
        ? 'owner'
        : idx <= 6
          ? 'group'
          : 'other';
    const isSpecial = 'sStT'.includes(ch);
    const info = explainPermChar(idx, ch, inode.type);
    return {
      index: idx,
      char: ch,
      zone,
      isSpecial,
      label: info.label,
      detail: info.detail,
    };
  });

  const fields = [
    {
      id: 'type',
      text: modeStr[0],
      zone: 'type',
      label: explainTypeChar(inode.type).label,
      detail: explainTypeChar(inode.type).detail,
    },
    {
      id: 'ownerPerms',
      text: modeStr.slice(1, 4),
      zone: 'owner',
      label: `Eigentuemer-Rechte (u): ${modeStr.slice(1, 4)}`,
      detail: `Gelten exklusiv fuer den Eigentuemer "${ownerName}" (Oktal-Ziffer ${(inode.mode >> 6) & 7}).`,
    },
    {
      id: 'groupPerms',
      text: modeStr.slice(4, 7),
      zone: 'group',
      label: `Gruppen-Rechte (g): ${modeStr.slice(4, 7)}`,
      detail: `Gelten fuer Mitglieder der Gruppe "${groupName}", sofern sie nicht der Eigentuemer sind (Oktal-Ziffer ${(inode.mode >> 3) & 7}).`,
    },
    {
      id: 'otherPerms',
      text: modeStr.slice(7, 10),
      zone: 'other',
      label: `Rechte fuer Andere (o): ${modeStr.slice(7, 10)}`,
      detail: `Gelten fuer alle uebrigen Benutzerkonten (Oktal-Ziffer ${inode.mode & 7}).`,
    },
    {
      id: 'links',
      text: String(links),
      zone: 'meta',
      label: `Hardlink-Zaehler: ${links}`,
      detail: inode.type === 'd'
        ? 'Bei Ordnern: 2 (fuer "." und den eigenen Eintrag) plus Anzahl direkter Unterordner.'
        : 'Anzahl der Verzeichniseintraege (Hardlinks), die auf diesen Inode zeigen.',
    },
    {
      id: 'owner',
      text: ownerName,
      zone: 'owner',
      label: `Eigentuemer: ${ownerName} (UID ${inode.ownerUid})`,
      detail: 'Der Benutzer, dem dieser Eintrag gehoert. Nur Eigentuemer oder root duerfen chmod ausfuehren.',
    },
    {
      id: 'group',
      text: groupName,
      zone: 'group',
      label: `Gruppe: ${groupName} (GID ${inode.groupGid})`,
      detail: 'Die zugeordnete Gruppe. Aenderbar ueber chgrp (Eigentuemer fuer eigene Gruppen, sonst root).',
    },
    {
      id: 'size',
      text: String(inode.size),
      zone: 'meta',
      label: `Groesse: ${inode.size} Byte`,
      detail: inode.type === 'd' ? 'Metadaten-Blockgroesse des Verzeichnisses.' : 'Dateigroesse in Bytes.',
    },
    {
      id: 'mtime',
      text: inode.mtime,
      zone: 'meta',
      label: `Aenderungszeit: ${inode.mtime}`,
      detail: 'Zeitpunkt der letzten Inhalts-Aenderung (mtime).',
    },
    {
      id: 'name',
      text: nameText,
      zone: 'meta',
      label: `Name: ${displayName}`,
      detail: inode.type === 'l'
        ? `Symbolischer Link mit Ziel "${inode.target}".`
        : 'Dateiname im aktuellen Verzeichnis (gespeichert im Elternverzeichnis, nicht im Inode selbst!).',
    },
  ];

  const fullLine = `${modeStr} ${String(links).padStart(2, ' ')} ${ownerName.padEnd(8, ' ')} ${groupName.padEnd(8, ' ')} ${String(inode.size).padStart(4, ' ')} ${inode.mtime} ${nameText}`;

  return {
    modeStr,
    octal4: formatOctal4(inode.mode),
    octal3: formatOctal3(inode.mode),
    binary: formatBinary(inode.mode),
    chars,
    fields,
    fullLine,
  };
}
