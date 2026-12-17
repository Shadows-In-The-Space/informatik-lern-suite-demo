/**
 * 10 progressive beginner-to-confident Linux Bash incident tickets with live auto-checking.
 */

export const QUESTS = [
  {
    id: 'q1-orientierung',
    ticketId: '#CLI-01',
    urgency: 'Normal',
    reporter: 'Alex (Entwicklung)',
    story: 'Tag 1 im Team! Alex hat irgendwo eine versteckte Konfig-Notiz (.geheim.txt) abgelegt – finde Standort und Datei.',
    nudge: 'Nutze zuerst den Befehl für „aktuelles Arbeitsverzeichnis“ und danach eine Listenansicht, die auch versteckte Punkt-Dateien zeigt.',
    debrief: 'Alex: „Top! Du weißt jetzt immer, wo du bist – und übersiehst keine versteckten Dateien mehr.“',
    baseXp: 80,
    title: '1. Orientierung im Haus',
    commands: ['pwd', 'ls', 'ls -a'],
    goal: 'Finde heraus, wo du bist (`pwd`), und mache die versteckte Datei `.geheim.txt` in deinem Home-Ordner sichtbar (`ls -a` oder `ls -la`).',
    hint: 'Tippe zuerst `pwd` und danach `ls -a` ein.',
    check: (vfs, history) =>
      history.some((c) => c.trim() === 'pwd') &&
      history.some((c) => /^ls\s+.*-[a-zA-Z]*a/.test(c.trim())),
  },
  {
    id: 'q2-navigation',
    ticketId: '#CLI-02',
    urgency: 'Normal',
    reporter: 'Alex (Entwicklung)',
    story: 'Die Webapp-Dateien liegen tief im Projektordner. Navigiere direkt dorthin und verschaff dir einen Überblick.',
    nudge: 'Wechsle mit dem Pfad-Befehl nach projekte/webapp und liste danach den Inhalt dieses Ordners auf.',
    debrief: 'Alex: „Sauber navigiert! Jetzt siehst du das Herzstück unserer Webapp.“',
    baseXp: 85,
    title: '2. Durch Zimmer wandern',
    commands: ['cd', 'cd ..', 'ls'],
    goal: 'Wechsle in den Ordner `/home/alex/projekte/webapp` und schau dir dort mit `ls` den Inhalt an.',
    hint: 'Tippe `cd projekte/webapp` (oder Schritt fuer Schritt `cd projekte` dann `cd webapp`) und danach `ls`.',
    check: (vfs, history) =>
      vfs.cwd === '/home/alex/projekte/webapp' &&
      history.length > 0 &&
      /^ls(\s|$)/.test(history[history.length - 1].trim()),
  },
  {
    id: 'q3-struktur',
    ticketId: '#CLI-03',
    urgency: 'Normal',
    reporter: 'Marketing-Team',
    story: 'Für den Launch brauchen wir sofort einen neuen Ordnerbaum ~/urlaub/2026/fotos samt leerer Platzhalter-Datei liste.txt.',
    nudge: 'Mit der richtigen Option legt mkdir mehrere verschachtelte Ordner auf einmal an. Eine leere Datei entsteht mit touch.',
    debrief: 'Marketing-Team: „Klasse, drei Ordner auf einen Schlag plus Datei angelegt!“',
    baseXp: 90,
    title: '3. Neue Ordner bauen',
    commands: ['mkdir -p', 'touch'],
    goal: 'Erstelle die verschachtelte Ordnerstruktur `/home/alex/urlaub/2026/fotos` und lege darin eine Datei `liste.txt` an.',
    hint: 'Probiere `mkdir -p ~/urlaub/2026/fotos` und danach `touch ~/urlaub/2026/fotos/liste.txt`.',
    check: (vfs) => {
      const f = vfs.getNode('/home/alex/urlaub/2026/fotos/liste.txt');
      return Boolean(f && f.type === 'file');
    },
  },
  {
    id: 'q4-kopieren',
    ticketId: '#CLI-04',
    urgency: 'Hoch',
    reporter: 'Alex (Entwicklung)',
    story: 'Bevor wir etwas umbauen: Erstelle eine Sicherheitskopie von notizen.txt im Backup-Ordner – das Original muss bleiben!',
    nudge: 'Der Kopierbefehl erwartet Quelle und Ziel. Mit ~/ startest du unabhängig von deinem aktuellen Ordner immer im Home.',
    debrief: 'Alex: „Backup gesichert! Jetzt können wir gefahrlos weiterarbeiten.“',
    baseXp: 95,
    title: '4. Kopieren statt Verlieren',
    commands: ['cp'],
    goal: 'Kopiere `/home/alex/dokumente/notizen.txt` als Backup in den Ordner `/home/alex/projekte/backup/`. Das Original muss bleiben!',
    hint: 'Von ueberall funktioniert: `cp ~/dokumente/notizen.txt ~/projekte/backup/`',
    check: (vfs) =>
      Boolean(vfs.getNode('/home/alex/dokumente/notizen.txt')) &&
      Boolean(vfs.getNode('/home/alex/projekte/backup/notizen.txt')),
  },
  {
    id: 'q5-verschieben',
    ticketId: '#CLI-05',
    urgency: 'Normal',
    reporter: 'Team-Lead',
    story: 'Im Dokumenten-Ordner herrscht Chaos. Räume todo.txt sauber in den Unterordner archiv/ um.',
    nudge: 'Verschieben funktioniert wie Kopieren, entfernt aber die Datei am alten Ort (mv Quelle Ziel).',
    debrief: 'Team-Lead: „Sehr aufgeräumt – Original weg, Datei sicher im Archiv!“',
    baseXp: 100,
    title: '5. Aufraeumen mit mv',
    commands: ['mv'],
    goal: 'Verschiebe `/home/alex/dokumente/todo.txt` in den Ordner `/home/alex/dokumente/archiv/` (beobachte rechts, wie die Datei umzieht!).',
    hint: 'Tippe `mv ~/dokumente/todo.txt ~/dokumente/archiv/`.',
    check: (vfs) =>
      !vfs.getNode('/home/alex/dokumente/todo.txt') &&
      Boolean(vfs.getNode('/home/alex/dokumente/archiv/todo.txt')),
  },
  {
    id: 'q6-schreiben',
    ticketId: '#CLI-06',
    urgency: 'Normal',
    reporter: 'Alex (Entwicklung)',
    story: 'Dokumentiere deinen Fortschritt direkt im Terminal: Lege ~/tagebuch.txt mit Text an und lies den Inhalt aus.',
    nudge: 'Mit echo und der Umleitung > schreibst du Text direkt in eine Datei. Zum Auslesen gibt es den kurzen Anzeige-Befehl.',
    debrief: 'Alex: „Cool, Textumleitung und cat sitzen – ganz ohne grafischen Editor!“',
    baseXp: 105,
    title: '6. Lesen & Schreiben mit >',
    commands: ['cat', 'echo >'],
    goal: 'Erstelle eine Datei `/home/alex/tagebuch.txt` mit Inhalt ueber `echo "..." > ~/tagebuch.txt` und lies sie mit `cat` aus.',
    hint: 'Tippe `echo "Mein erster Linux-Erfolg" > ~/tagebuch.txt` und dann `cat ~/tagebuch.txt`.',
    check: (vfs, history) => {
      const f = vfs.getNode('/home/alex/tagebuch.txt');
      return Boolean(f && f.type === 'file' && f.content.trim().length > 0 && history.some((c) => c.startsWith('cat ')));
    },
  },
  {
    id: 'q7-grep-pipe',
    ticketId: '#CLI-07',
    urgency: 'Kritisch',
    reporter: 'Monitoring-Alert',
    story: 'Die Webapp meldet Störungen! Filter in ~/logs/server.log alle ERROR-Zeilen und zähle sie mit einer Pipe.',
    nudge: 'Kombiniere Textsuche (grep) über das Pipe-Symbol | mit dem Zeilenzähler (wc -l).',
    debrief: 'Monitoring-Alert: „Treffer! 3 ERROR-Zeilen sofort aus dem Log gefischt.“',
    baseXp: 115,
    title: '7. Logs filtern mit grep & Pipe',
    commands: ['grep', '|', 'wc -l'],
    goal: 'Zaehle mit `grep` und einer Pipe (`|`), wie viele `ERROR`-Zeilen in `/home/alex/logs/server.log` stehen.',
    hint: 'Tippe `grep ERROR ~/logs/server.log | wc -l`.',
    check: (_vfs, history) =>
      history.some((c) => /grep\s+.*error/i.test(c) && c.includes('|') && c.includes('wc')),
  },
  {
    id: 'q8-rechte',
    ticketId: '#CLI-08',
    urgency: 'Kritisch',
    reporter: 'Alex (Entwicklung)',
    story: 'Finale vor dem Start: ~/projekte/webapp/start.sh lässt sich noch nicht ausführen – gib dem Skript Ausführungsrechte!',
    nudge: 'Setze mit chmod das Ausführungsbit (+x) auf start.sh und prüfe rechts auf die grüne Hervorhebung.',
    debrief: 'Alex: „start.sh ist ausführbar – unser Webapp-Arbeitsplatz ist komplett startklar!“',
    baseXp: 125,
    title: '8. Skript ausfuehrbar machen',
    commands: ['chmod +x', 'ls -l'],
    goal: 'Gib dem Skript `/home/alex/projekte/webapp/start.sh` Ausfuehrungsrechte (`chmod +x`) – achte rechts auf die Rechte-Anzeige!',
    hint: 'Tippe `chmod +x ~/projekte/webapp/start.sh` und pruefe mit `ls -l ~/projekte/webapp`.',
    check: (vfs) => {
      const f = vfs.getNode('/home/alex/projekte/webapp/start.sh');
      return Boolean(f && f.perms.includes('x'));
    },
  },
  {
    id: 'q9-tar-backup',
    ticketId: '#CLI-09',
    urgency: 'Hoch',
    reporter: 'Ops-Team',
    story: 'Vor dem nächsten Deployment braucht das Ops-Team ein platzsparendes Komplett-Backup des Webapp-Ordners im Backup-Verzeichnis.',
    nudge: 'Packe mit tar einen Umzugskarton (-c), komprimiere mit gzip (-z), zeige die Dateien (-v) und gib mit -f den Zielnamen webapp.tar.gz an.',
    debrief: 'Ops-Team: „Perfektes .tar.gz-Archiv! Alle Webapp-Dateien sauber gebündelt und komprimiert.“',
    baseXp: 120,
    title: '9. Backup-Archiv mit tar & gzip',
    commands: ['tar -czvf', 'ls -l'],
    goal: 'Packe `/home/alex/projekte/webapp` als gzip-komprimiertes Archiv unter `/home/alex/projekte/backup/webapp.tar.gz`.',
    hint: 'Tippe `tar -czvf ~/projekte/backup/webapp.tar.gz ~/projekte/webapp` (Reihenfolge: erst Ziel-Archiv hinter `-f`, dann Quelle!).',
    check: (vfs) => {
      const node = vfs.getNode('/home/alex/projekte/backup/webapp.tar.gz');
      if (!node || node.type !== 'file' || !node.archive) return false;
      const a = node.archive;
      const tarInner = a.format === 'tar'
        ? (a.compression === 'gzip' ? a : null)
        : (a.format === 'single' && a.compression === 'gzip' && a.innerArchive?.format === 'tar' ? a.innerArchive : null);
      if (!tarInner || !Array.isArray(tarInner.entries)) return false;
      return tarInner.entries.some((e) => /(README\.md|index\.html|start\.sh)$/.test(e.path));
    },
  },
  {
    id: 'q10-archiv-entpacken',
    ticketId: '#CLI-10',
    urgency: 'Kritisch',
    reporter: 'Ops-Team',
    story: 'Finale! Im Ordner ~/downloads liegt ein bzip2-Archiv hotfix.tar.bz2. Prüfe erst den Inhalt und entpacke den Hotfix direkt in den Webapp-Ordner!',
    nudge: 'Schau zuerst gefahrlos mit tar -tjvf hinein (-t = testen, -j = bzip2) und entpacke danach mit -xjvf und -C in den Zielordner.',
    debrief: 'Ops-Team: „Erst geprüft, dann gezielt nach ~/projekte/webapp entpackt – souveräne Linux-Praxis!“',
    baseXp: 135,
    isFinale: true,
    title: '10. Hotfix (.tar.bz2) pruefen & entpacken',
    commands: ['tar -tjvf', 'tar -xjvf -C'],
    goal: 'Liste den Inhalt von `~/downloads/hotfix.tar.bz2` mit `tar -tjvf` auf und entpacke das Archiv anschliessend in `/home/alex/projekte/webapp/`.',
    hint: 'Tippe `tar -tjvf ~/downloads/hotfix.tar.bz2` und danach `tar -xjvf ~/downloads/hotfix.tar.bz2 -C ~/projekte/webapp`.',
    check: (vfs, history) => {
      const listed = history.some((c) => /^tar\s+.*t/.test(c.trim()));
      const conf = vfs.getNode('/home/alex/projekte/webapp/hotfix/patch.conf');
      return Boolean(listed && conf && conf.type === 'file');
    },
  },
];
