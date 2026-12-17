/**
 * German beginner-friendly command encyclopedia & live command-anatomy explainer.
 */

export const COMMAND_DOCS = {
  pwd: {
    category: 'Navigation',
    short: 'Zeigt deinen aktuellen Standort',
    syntax: 'pwd',
    explain: 'Print Working Directory – zeigt den vollstaendigen Pfad des Ordners an, in dem du dich gerade befindest.',
    examples: ['pwd'],
    flags: {},
  },
  ls: {
    category: 'Navigation',
    short: 'Zeigt Inhalt eines Ordners',
    syntax: 'ls [Optionen] [Ordner]',
    explain: 'Listet alle Dateien und Unterordner auf. Ohne Argument wird dein aktueller Ordner angezeigt.',
    examples: ['ls', 'ls -a', 'ls -la', 'ls projekte'],
    flags: {
      '-a': 'zeigt auch versteckte Dateien (mit Punkt am Anfang, z. B. .geheim.txt)',
      '-l': 'ausfuehrliche Liste mit Rechten, Besitzer und Groesse',
      '-la': 'ausfuehrliche Liste inkl. versteckter Dateien',
      '-al': 'ausfuehrliche Liste inkl. versteckter Dateien',
      '-R': 'zeigt auch alle Unterordner rekursiv an',
    },
  },
  cd: {
    category: 'Navigation',
    short: 'Wechselt in einen anderen Ordner',
    syntax: 'cd [Zielordner]',
    explain: 'Change Directory – bewegt deinen Standort im Dateibaum. "cd .." geht eine Ebene hoch, "cd ~" oder "cd" springt direkt nach Hause.',
    examples: ['cd projekte', 'cd ..', 'cd ../bilder', 'cd ~', 'cd /home/alex/logs'],
    flags: {},
  },
  tree: {
    category: 'Navigation',
    short: 'Zeigt Ordner als Baum im Terminal',
    syntax: 'tree [Ordner]',
    explain: 'Zeichnet die Ordnerstruktur als Text-Baum direkt im Terminal.',
    examples: ['tree', 'tree projekte'],
    flags: { '-a': 'zeigt auch versteckte Dateien' },
  },
  mkdir: {
    category: 'Dateien & Ordner',
    short: 'Erstellt einen neuen Ordner',
    syntax: 'mkdir [-p] <Ordnername>',
    explain: 'Make Directory – legt einen neuen Ordner an. Mit "-p" werden auch fehlende Zwischenordner automatisch miterstellt.',
    examples: ['mkdir fotos', 'mkdir -p urlaub/2026/sommer'],
    flags: {
      '-p': 'erstellt fehlende Elternordner automatisch mit (kein Fehler wenn schon vorhanden)',
    },
  },
  touch: {
    category: 'Dateien & Ordner',
    short: 'Erstellt eine leere Datei',
    syntax: 'touch <Dateiname>',
    explain: 'Legt eine neue leere Datei an (oder aktualisiert den Zeitstempel einer bestehenden Datei).',
    examples: ['touch hallo.txt', 'touch dokumente/plan.md'],
    flags: {},
  },
  cp: {
    category: 'Dateien & Ordner',
    short: 'Kopiert Dateien oder Ordner',
    syntax: 'cp [-r] <Quelle> <Ziel>',
    explain: 'Copy – erstellt ein Duplikat. Die Originaldatei bleibt unangetastet. Fuer ganze Ordner braucht man "-r".',
    examples: ['cp dokumente/notizen.txt projekte/backup/', 'cp -r bilder projekte/backup/'],
    flags: {
      '-r': 'rekursiv – kopiert ganze Ordner inklusive Inhalt',
      '-R': 'rekursiv – kopiert ganze Ordner inklusive Inhalt',
    },
  },
  mv: {
    category: 'Dateien & Ordner',
    short: 'Verschiebt oder benennt um',
    syntax: 'mv <Quelle> <Ziel>',
    explain: 'Move – bewegt eine Datei/einen Ordner an einen neuen Ort ODER benennt sie im selben Ordner um.',
    examples: ['mv notizen.txt archiv/', 'mv alt.txt neu.txt'],
    flags: {},
  },
  rm: {
    category: 'Dateien & Ordner',
    short: 'Loescht Dateien oder Ordner',
    syntax: 'rm [-r] [-f] <Pfad>',
    explain: 'Remove – loescht dauerhaft (ohne Papierkorb!). Fuer Ordner braucht man "-r". Hier in der App schuetzt dich jederzeit "Undo".',
    examples: ['rm hallo.txt', 'rm -r alter_ordner'],
    flags: {
      '-r': 'rekursiv – loescht Ordner samt komplettem Inhalt',
      '-f': 'erzwingen – keine Fehlermeldung wenn Datei fehlt',
      '-rf': 'rekursiv & erzwungen (im echten Linux sehr vorsichtig nutzen!)',
    },
  },
  rmdir: {
    category: 'Dateien & Ordner',
    short: 'Loescht einen leeren Ordner',
    syntax: 'rmdir <Ordner>',
    explain: 'Sichere Variante zum Loeschen: entfernt einen Ordner nur dann, wenn er komplett leer ist.',
    examples: ['rmdir dokumente/archiv'],
    flags: {},
  },
  cat: {
    category: 'Lesen & Schreiben',
    short: 'Zeigt Dateiinhalt an',
    syntax: 'cat <Datei>',
    explain: 'Concatenate – gibt den gesamten Text einer Datei direkt im Terminal aus.',
    examples: ['cat willkommen.txt', 'cat logs/server.log'],
    flags: { '-n': 'nummeriert jede Zeile' },
  },
  head: {
    category: 'Lesen & Schreiben',
    short: 'Zeigt die ersten Zeilen einer Datei',
    syntax: 'head [-n Anzahl] <Datei>',
    explain: 'Ideal fuer grosse Logdateien: zeigt standardmaessig die ersten 5 Zeilen (oder mit -n beliebig viele).',
    examples: ['head logs/server.log', 'head -n 3 logs/server.log'],
    flags: { '-n': 'Anzahl der Zeilen vom Dateianfang' },
  },
  tail: {
    category: 'Lesen & Schreiben',
    short: 'Zeigt die letzten Zeilen einer Datei',
    syntax: 'tail [-n Anzahl] <Datei>',
    explain: 'Zeigt das Ende einer Datei – perfekt um die neuesten Log-Eintraege zu pruefen.',
    examples: ['tail logs/server.log', 'tail -n 3 logs/server.log'],
    flags: { '-n': 'Anzahl der Zeilen vom Dateiende' },
  },
  echo: {
    category: 'Lesen & Schreiben',
    short: 'Gibt Text aus (oder schreibt mit >)',
    syntax: 'echo "Text" [> Datei | >> Datei]',
    explain: 'Schreibt Text ins Terminal. Zusammen mit ">" erstellt/ueberschreibt man Dateien, mit ">>" haengt man Text hinten an.',
    examples: ['echo "Hallo Linux"', 'echo "Neuer Eintrag" > notiz.txt', 'echo "Zeile 2" >> notiz.txt'],
    flags: {},
  },
  grep: {
    category: 'Suchen & Pipes',
    short: 'Sucht Textzeilen nach einem Muster',
    syntax: 'grep [-i] [-n] [-r] <Suchwort> [Datei/Ordner]',
    explain: 'Filtert nur Zeilen heraus, die dein Suchwort enthalten. Funktioniert auf Dateien oder hinter einer Pipe "|".',
    examples: ['grep ERROR logs/server.log', 'grep -in error logs/server.log', 'cat logs/server.log | grep INFO'],
    flags: {
      '-i': 'ignoriert Gross-/Kleinschreibung',
      '-n': 'zeigt Zeilennummern mit an',
      '-r': 'durchsucht ganze Ordner rekursiv',
      '-in': 'ignoriert Gross-/Kleinschreibung + Zeilennummern',
    },
  },
  find: {
    category: 'Suchen & Pipes',
    short: 'Findet Dateien & Ordner im Baum',
    syntax: 'find [Startordner] [-name "*.txt"] [-type f|d]',
    explain: 'Durchsucht rekursiv alle Unterordner nach Dateinamen oder Typen (f = Datei, d = Ordner).',
    examples: ['find . -name "*.txt"', 'find ~ -type d', 'find projekte -name "*.sh"'],
    flags: {
      '-name': 'filtert nach Dateiname (mit * als Platzhalter)',
      '-type': 'f = nur Dateien, d = nur Ordner',
    },
  },
  wc: {
    category: 'Suchen & Pipes',
    short: 'Zaehlt Zeilen, Woerter und Zeichen',
    syntax: 'wc [-l|-w|-c] [Datei]',
    explain: 'Word Count – extrem nuetzlich am Ende einer Pipe, z. B. um Treffer von grep zu zaehlen.',
    examples: ['wc -l logs/server.log', 'grep ERROR logs/server.log | wc -l'],
    flags: {
      '-l': 'zaehlt nur Zeilen',
      '-w': 'zaehlt nur Woerter',
      '-c': 'zaehlt nur Zeichen/Bytes',
    },
  },
  sort: {
    category: 'Suchen & Pipes',
    short: 'Sortiert Textzeilen alphabetisch',
    syntax: 'sort [-r] [Datei]',
    explain: 'Sortiert Zeilen von A bis Z (oder mit "-r" rueckwaerts von Z bis A).',
    examples: ['sort dokumente/notizen.txt', 'sort -r dokumente/notizen.txt'],
    flags: { '-r': 'umgekehrte Reihenfolge (Z bis A)' },
  },
  uniq: {
    category: 'Suchen & Pipes',
    short: 'Entfernt aufeinanderfolgende Duplikate',
    syntax: 'sort <Datei> | uniq',
    explain: 'Filtert doppelte Nachbarzeilen heraus – wird fast immer hinter "sort" per Pipe genutzt.',
    examples: ['sort dokumente/notizen.txt | uniq'],
    flags: { '-c': 'zaehlt wie oft jede Zeile vorkommt' },
  },
  chmod: {
    category: 'System & Rechte',
    short: 'Aendert Datei-Berechtigungen',
    syntax: 'chmod <Modus> <Datei>',
    explain: 'Change Mode – legt fest, wer eine Datei lesen (r), schreiben (w) oder ausfuehren (x) darf.',
    examples: ['chmod +x projekte/webapp/start.sh', 'chmod 644 willkommen.txt', 'chmod 755 projekte/webapp/start.sh'],
    flags: {},
  },
  whoami: {
    category: 'System & Rechte',
    short: 'Zeigt deinen Benutzernamen',
    syntax: 'whoami',
    explain: 'Zeigt an, als welcher Linux-Benutzer du gerade angemeldet bist.',
    examples: ['whoami'],
    flags: {},
  },
  history: {
    category: 'System & Rechte',
    short: 'Zeigt deine letzten Befehle',
    syntax: 'history',
    explain: 'Listet alle Befehle auf, die du in dieser Sitzung ausgefuehrt hast. Mit Pfeil-Hoch kannst du sie direkt wiederholen.',
    examples: ['history'],
    flags: {},
  },
  man: {
    category: 'System & Rechte',
    short: 'Handbuch zu einem Befehl',
    syntax: 'man <Befehl>',
    explain: 'Manual – oeffnet eine kompakte deutsche Erklaerung zu jedem unterstuetzten Befehl direkt im Terminal.',
    examples: ['man cp', 'man grep', 'man chmod'],
    flags: {},
  },
  clear: {
    category: 'System & Rechte',
    short: 'Raeumt den Terminal-Bildschirm auf',
    syntax: 'clear',
    explain: 'Leert die Terminal-Ausgabe (loescht aber KEINE Dateien!).',
    examples: ['clear'],
    flags: {},
  },
  tar: {
    category: 'Archive & Kompression',
    short: 'Buendelt & komprimiert Archive (.tar, .tar.gz, .tar.bz2, .tar.xz)',
    syntax: 'tar -[c|x|t][z|j|J][v]f <Archiv> [Dateien/Ordner] [-C Ziel]',
    explain: 'Tape Archiver – packt viele Dateien/Ordner in einen "Umzugskarton" (.tar). Mit -z (gzip), -j (bzip2) oder -J (xz) wird der Karton zusaetzlich vakuumverpackt.',
    examples: [
      'tar -czvf projekte/backup/webapp.tar.gz projekte/webapp',
      'tar -tjvf downloads/hotfix.tar.bz2',
      'tar -xjvf downloads/hotfix.tar.bz2 -C projekte/webapp',
    ],
    flags: {
      '-c': 'create – neues Archiv erstellen',
      '-x': 'extract – Archiv entpacken',
      '-t': 'list – Inhalt des Archivs nur anzeigen (ohne Entpacken)',
      '-v': 'verbose – jede verarbeitete Datei anzeigen',
      '-f': 'file – direkt danach folgt der Dateiname des Archivs',
      '-z': 'gzip-Kompression (.tar.gz / .tgz) – schnell & Standard',
      '-j': 'bzip2-Kompression (.tar.bz2 / .tbz2) – stark & kompakt',
      '-J': 'xz-Kompression (.tar.xz / .txz) – maximale Platzersparnis',
      '-C': 'Zielordner angeben, in den entpackt (oder gewechselt) wird',
      '-czvf': 'erstellen (-c) + gzip (-z) + anzeigen (-v) + Archivdatei (-f)',
      '-xzvf': 'entpacken (-x) + gzip (-z) + anzeigen (-v) + Archivdatei (-f)',
      '-tzvf': 'auflisten (-t) + gzip (-z) + anzeigen (-v) + Archivdatei (-f)',
      '-cjvf': 'erstellen (-c) + bzip2 (-j) + anzeigen (-v) + Archivdatei (-f)',
      '-xjvf': 'entpacken (-x) + bzip2 (-j) + anzeigen (-v) + Archivdatei (-f)',
      '-tjvf': 'auflisten (-t) + bzip2 (-j) + anzeigen (-v) + Archivdatei (-f)',
      '-cJf': 'erstellen (-c) + xz (-J) + Archivdatei (-f)',
      '-xJvf': 'entpacken (-x) + xz (-J) + anzeigen (-v) + Archivdatei (-f)',
      '-tJvf': 'auflisten (-t) + xz (-J) + anzeigen (-v) + Archivdatei (-f)',
      '-cvf': 'erstellen (-c) ohne Kompression (.tar) + anzeigen (-v) + Archivdatei (-f)',
      '-xvf': 'entpacken (-x) + anzeigen (-v) + Archivdatei (-f)',
      '-tvf': 'auflisten (-t) + anzeigen (-v) + Archivdatei (-f)',
    },
  },
  gzip: {
    category: 'Archive & Kompression',
    short: 'Komprimiert einzelne Dateien schnell zu .gz',
    syntax: 'gzip [-k] [-d] <Datei>',
    explain: 'Schrumpft eine einzelne Datei zu <Datei>.gz. Standardmaessig wird das Original ersetzt (mit -k bleibt es erhalten). Fuer ganze Ordner vorher tar nutzen!',
    examples: ['gzip -k logs/server.log', 'gzip -d logs/server.log.gz'],
    flags: {
      '-k': 'keep – Originaldatei nach dem Packen behalten',
      '-d': 'decompress – .gz-Datei wieder entpacken (wie gunzip)',
    },
  },
  gunzip: {
    category: 'Archive & Kompression',
    short: 'Entpackt .gz-Dateien wieder zum Original',
    syntax: 'gunzip [-k] <Datei.gz>',
    explain: 'Macht gzip rueckgaengig und stellt die urspruengliche Datei aus einer .gz-Datei wieder her.',
    examples: ['gunzip logs/server.log.gz', 'gunzip -k logs/server.log.gz'],
    flags: {
      '-k': 'keep – .gz-Archiv zusaetzlich behalten',
    },
  },
  bzip2: {
    category: 'Archive & Kompression',
    short: 'Komprimiert einzelne Dateien stark zu .bz2',
    syntax: 'bzip2 [-k] [-d] <Datei>',
    explain: 'Packt eine einzelne Datei noch kleiner als gzip (.bz2), braucht dafuer etwas mehr Rechenzeit.',
    examples: ['bzip2 -k logs/server.log', 'bzip2 -d logs/server.log.bz2'],
    flags: {
      '-k': 'keep – Originaldatei behalten',
      '-d': 'decompress – .bz2-Datei wieder entpacken (wie bunzip2)',
    },
  },
  bunzip2: {
    category: 'Archive & Kompression',
    short: 'Entpackt .bz2-Dateien wieder zum Original',
    syntax: 'bunzip2 [-k] <Datei.bz2>',
    explain: 'Entpackt eine mit bzip2 komprimierte .bz2-Datei.',
    examples: ['bunzip2 logs/server.log.bz2', 'bunzip2 -k logs/server.log.bz2'],
    flags: {
      '-k': 'keep – .bz2-Datei zusaetzlich behalten',
    },
  },
  xz: {
    category: 'Archive & Kompression',
    short: 'Maximale Kompression fuer einzelne Dateien (.xz)',
    syntax: 'xz [-k] [-d] <Datei>',
    explain: 'Erzeugt die kleinsten Archive (.xz) – ideal fuer Linux-ISO-Images oder grosse Backups.',
    examples: ['xz -k logs/server.log', 'xz -d logs/server.log.xz'],
    flags: {
      '-k': 'keep – Originaldatei behalten',
      '-d': 'decompress – .xz-Datei wieder entpacken (wie unxz)',
    },
  },
  unxz: {
    category: 'Archive & Kompression',
    short: 'Entpackt .xz-Dateien wieder zum Original',
    syntax: 'unxz [-k] <Datei.xz>',
    explain: 'Entpackt eine mit xz komprimierte .xz-Datei.',
    examples: ['unxz logs/server.log.xz', 'unxz -k logs/server.log.xz'],
    flags: {
      '-k': 'keep – .xz-Datei zusaetzlich behalten',
    },
  },
  zip: {
    category: 'Archive & Kompression',
    short: 'Erstellt plattformuebergreifende .zip-Archive',
    syntax: 'zip [-r] <Archiv.zip> <Quellen...>',
    explain: 'Buendelt und komprimiert Dateien in einem Schritt zu einer .zip-Datei – kompatibel mit Windows, macOS und Linux. Fuer Ordner "-r" angeben!',
    examples: ['zip -r dokumente.zip dokumente', 'zip logs.zip logs/server.log'],
    flags: {
      '-r': 'rekursiv – ganze Ordner inklusive Unterordner einpacken',
    },
  },
  unzip: {
    category: 'Archive & Kompression',
    short: 'Zeigt oder entpackt .zip-Archive',
    syntax: 'unzip [-l] [-d Zielordner] <Archiv.zip>',
    explain: 'Entpackt ein .zip-Archiv (optional mit -d in einen Zielordner) oder listet den Inhalt mit -l auf.',
    examples: ['unzip -l dokumente.zip', 'unzip dokumente.zip -d projekte/backup'],
    flags: {
      '-l': 'list – Inhalt nur auflisten, nichts entpacken',
      '-d': 'Zielordner fuer das Entpacken angeben',
    },
  },
};

const TAR_CHAR_MEANINGS = {
  c: 'erstellen',
  x: 'entpacken',
  t: 'auflisten',
  v: 'anzeigen',
  f: 'Archivdatei',
  z: 'gzip',
  j: 'bzip2',
  J: 'xz',
};

function explainTarFlagCluster(rawToken) {
  const letters = rawToken.startsWith('-') ? rawToken.slice(1) : rawToken;
  const parts = [];
  for (const ch of letters) {
    if (TAR_CHAR_MEANINGS[ch]) parts.push(`${ch}=${TAR_CHAR_MEANINGS[ch]}`);
  }
  return parts.length > 0 ? parts.join(', ') : 'tar-Option';
}

export function explainCommandTokens(input, vfs) {
  const trimmed = (input || '').trim();
  if (!trimmed) return [];
  const chips = [];
  const parts = trimmed.match(/(?:[^\s"']+|"[^"]*"|'[^']*')+/g) || [];
  let expectCmd = true;
  let currentCmd = '';
  let cmdStartIdx = 0;

  for (let i = 0; i < parts.length; i++) {
    const raw = parts[i];
    if (raw === '|') {
      chips.push({ kind: 'pipe', token: '|', desc: 'Pipe: leitet Ausgabe als Eingabe an den naechsten Befehl weiter' });
      expectCmd = true;
      currentCmd = '';
      continue;
    }
    if (raw === '>' || raw === '>>') {
      chips.push({
        kind: 'redir',
        token: raw,
        desc: raw === '>' ? 'Umleitung: schreibt Ausgabe in Datei (ueberschreibt)' : 'Umleitung: haengt Ausgabe hinten an Datei an',
      });
      continue;
    }
    if (expectCmd) {
      currentCmd = raw;
      cmdStartIdx = i;
      const doc = COMMAND_DOCS[raw];
      chips.push({
        kind: doc ? 'cmd' : 'unknown',
        token: raw,
        desc: doc ? doc.short : 'Unbekannter Befehl – tippe "help" fuer alle Befehle',
      });
      expectCmd = false;
      continue;
    }
    const isBsdTarCluster = currentCmd === 'tar' && i === cmdStartIdx + 1 && !raw.startsWith('-') && /^[cxtvzjJf]+$/.test(raw);
    if ((raw.startsWith('-') && raw.length > 1) || isBsdTarCluster) {
      const doc = COMMAND_DOCS[currentCmd];
      let fdesc = doc?.flags?.[raw];
      if (!fdesc && currentCmd === 'tar') {
        fdesc = explainTarFlagCluster(raw);
      }
      chips.push({ kind: 'flag', token: raw, desc: fdesc || 'Option / Schalter' });
      continue;
    }
    // Check if path-like for file/dir commands
    const pathCmds = new Set([
      'cd', 'ls', 'tree', 'mkdir', 'rmdir', 'touch', 'cp', 'mv', 'rm',
      'cat', 'head', 'tail', 'chmod', 'find', 'wc', 'sort', 'uniq',
      'tar', 'gzip', 'gunzip', 'bzip2', 'bunzip2', 'xz', 'unxz', 'zip', 'unzip',
    ]);
    if (pathCmds.has(currentCmd) && !raw.startsWith('"') && !raw.startsWith("'")) {
      const trace = vfs.tracePath(raw);
      const isCreateTarget =
        ['mkdir', 'touch', 'cp', 'mv'].includes(currentCmd) ||
        (currentCmd === 'zip' && !parts.slice(cmdStartIdx + 1, i).some((p) => !p.startsWith('-'))) ||
        (currentCmd === 'tar' && parts.slice(cmdStartIdx + 1, i).some((p) => /^-?[a-zA-Z]*c/.test(p)) && parts[i - 1]?.endsWith('f')) ||
        (currentCmd === 'unzip' && parts[i - 1] === '-d');

      if (trace.exists) {
        const typ = trace.node.type === 'dir' ? 'Ordner' : 'Datei';
        chips.push({ kind: 'path-ok', token: raw, desc: `${typ} gefunden: ${trace.absPath}` });
      } else if (isCreateTarget) {
        chips.push({ kind: 'path-new', token: raw, desc: `Wird neu angelegt / Ziel: ${trace.absPath}` });
      } else {
        chips.push({
          kind: 'path-err',
          token: raw,
          desc: `Nicht gefunden ("${trace.missingSegment}" fehlt in ${trace.existingPrefix})`,
        });
      }
      continue;
    }
    chips.push({ kind: 'arg', token: raw, desc: 'Argument / Text' });
  }
  return chips;
}
