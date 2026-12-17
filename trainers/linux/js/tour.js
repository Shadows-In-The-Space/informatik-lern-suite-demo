/**
 * Guided Tour & Glossary for the Linux Terminal Trainer (integrated in Lern-Suite).
 */

export const LINUX_GLOSSARY = [
  {
    id: 'wurzel',
    term: 'Wurzelverzeichnis (/)',
    badge: '🏠 Ganzes Haus',
    simple: 'Der oberste Startpunkt des gesamten Linux-Dateisystems. Alle anderen Ordner liegen darunter.',
    analogy: 'Das gesamte Haus – von hier aus erreicht man jeden Raum.',
    inApp: 'Ganz oben im Ordnerbaum steht „/ (Wurzel)“.',
  },
  {
    id: 'home',
    term: 'Home-Ordner (~)',
    badge: '🛋️ Wohnzimmer',
    simple: 'Dein persönlicher Benutzerordner (hier /home/alex). Das Zeichen ~ ist die schnelle Abkürzung dafür.',
    analogy: 'Dein eigenes Zimmer im Haus – mit „cd ~“ bist du von überall in 1 Sekunde wieder zuhause.',
    inApp: 'Du startest standardmäßig in /home/alex (~).',
  },
  {
    id: 'pfad',
    term: 'Relativer vs. Absoluter Pfad',
    badge: '🧭 Wegbeschreibung',
    simple: 'Absolut startet immer mit / (z. B. /home/alex/bilder). Relativ startet von deinem aktuellen Standort (z. B. ../bilder).',
    analogy: 'Absolut = vollständige Postadresse; Relativ = „eine Tür raus und links abbiegen“.',
    inApp: 'Klicke auf einen Ordner im Baum – im Inspektor siehst du sofort beide Pfade!',
  },
  {
    id: 'dotdot',
    term: 'Punkt (.) und Doppelpunkt (..)',
    badge: '⬆️ Ebene hoch',
    simple: '„.“ bedeutet „dieser Ordner hier“, „..“ bedeutet „ein Ordner weiter oben (Elternordner)“.',
    analogy: 'Mit „cd ..“ gehst du aus dem Zimmer zurück in den Flur.',
    inApp: 'Tippe „cd ..“ und sieh, wie der gelbe Marker eine Ebene hochspringt.',
  },
  {
    id: 'versteckt',
    term: 'Versteckte Dateien (.name)',
    badge: '👁 Punkt vorne',
    simple: 'Unter Linux sind Dateien und Ordner mit einem Punkt am Anfang (z. B. .geheim.txt) standardmäßig unsichtbar.',
    analogy: 'Wie Konfigurations-Zettel hinter einem Bild – erst mit „ls -a“ werden sie sichtbar.',
    inApp: 'Nutze „ls -a“ im Terminal oder den Button „Versteckte: An“ oben.',
  },
  {
    id: 'pipe',
    term: 'Pipe (|) & Umleitung (> / >>)',
    badge: '🔗 Verketten',
    simple: '„|“ leitet die Ausgabe eines Befehls als Eingabe an den nächsten weiter. „>“ speichert Ausgabe in eine Datei.',
    analogy: 'Wie ein Fließband: erst mit grep filtern, dann mit wc -l zählen!',
    inApp: 'Teste „grep ERROR logs/server.log | wc -l“ im Terminal.',
  },
  {
    id: 'rechte',
    term: 'Berechtigungen (rwx / chmod)',
    badge: '🔐 rwx',
    simple: 'r = lesen (read), w = schreiben (write), x = ausführen (execute). Mit chmod änderst du diese Rechte.',
    analogy: 'Schlüsselrechte für Besitzer, Gruppe und alle anderen.',
    inApp: 'Rechts neben jeder Datei im Baum steht z. B. -rw-r--r-- (wird grün nach chmod +x).',
  },
  {
    id: 'tar',
    term: 'tar-Archiv (Tape Archiver)',
    badge: '📦 Umzugskarton',
    simple: 'Bündelt viele Dateien und ganze Ordner inklusive Rechten in einer einzigen .tar-Datei – komprimiert allein aber noch nicht!',
    analogy: 'Ein Umzugskarton: alles liegt ordentlich in einer Kiste, braucht aber noch genauso viel Platz.',
    inApp: 'Im Tab „📦 Archive & Kompression“ kannst du tar-Befehle interaktiv zusammenbauen.',
  },
  {
    id: 'kompression',
    term: 'gzip (-z) · bzip2 (-j) · xz (-J)',
    badge: '💨 Vakuumbeutel',
    simple: 'Kompressionswerkzeuge für einzelne Dateien (oder kombiniert mit tar): gzip ist am schnellsten, bzip2 packt stärker, xz schrumpft maximal.',
    analogy: 'Der Vakuumbeutel um den Umzugskarton – erst wird gesaugt, dadurch entstehen .tar.gz, .tar.bz2 oder .tar.xz.',
    inApp: 'Teste z. B. „tar -czvf backup.tar.gz dokumente“ oder „gzip -k logs/server.log“.',
  },
  {
    id: 'zip',
    term: 'zip & unzip',
    badge: '🧳 Reisekoffer',
    simple: 'Bündelt und komprimiert Dateien/Ordner (-r) in einem Schritt zu einer .zip-Datei, die auch Windows und macOS direkt öffnen können.',
    analogy: 'Ein Reisekoffer mit Reißverschluss – passt auf jedem Betriebssystem.',
    inApp: 'Probiere „zip -r dokumente.zip dokumente“ und schau mit „unzip -l dokumente.zip“ hinein.',
  },
];

export const LINUX_TOUR_STEPS = [
  {
    id: 'lt1-welcome',
    title: 'Willkommen im Linux-Haus!',
    badge: 'Überblick',
    targetSelector: '.topbar',
    explanation:
      'Im echten Terminal sind Ordner unsichtbar. Hier siehst du rechts immer deinen kompletten Ordnerbaum live – und kannst alle Befehle angstfrei testen (inkl. Undo & Reset).',
    whyItMatters: 'Du kannst diese Tour oben rechts über „🎓 Tour“ jederzeit ein- oder ausschalten.',
    demoLabel: null,
    demoKey: null,
  },
  {
    id: 'lt2-tree',
    title: 'Schritt 1: Wo bin ich? (pwd & ls)',
    badge: '📍 Standort',
    targetSelector: '#tree-container',
    explanation:
      'Der gelbe Marker „📍 DU BIST HIER“ zeigt deinen aktuellen Ordner. Mit „pwd“ fragst du das Terminal nach deinem Standort, mit „ls -a“ listest du sogar versteckte Punkt-Dateien auf.',
    whyItMatters: 'Wer weiß, wo er steht, vertippt sich bei Dateipfaden fast nie.',
    demoLabel: '▶ Live vorführen: pwd & ls -a',
    demoKey: 'demo_pwd_ls',
  },
  {
    id: 'lt3-anatomy',
    title: 'Schritt 2: Live-Vorschau beim Tippen',
    badge: '👁 Vorschau',
    targetSelector: '#anatomy-bar',
    explanation:
      'Schon WÄHREND du einen Befehl tippst, zerlegt diese Leiste jeden Baustein (Befehl, Option, Pfad) in verständliches Deutsch – und der Ordnerbaum markiert dein Ziel grün oder einen Tippfehler rot!',
    whyItMatters: 'So erkennst du Fehler sofort, noch bevor du Enter drückst.',
    demoLabel: '▶ Beispiel eintippen: cd projekte/webapp',
    demoKey: 'demo_preview_cd',
  },
  {
    id: 'lt4-mkdir-cp',
    title: 'Schritt 3: Ordner bauen & kopieren (mkdir, cp, mv)',
    badge: '📁 Struktur',
    targetSelector: '#terminal-output',
    explanation:
      'Mit „mkdir -p“ baust du verschachtelte Ordner auf einmal. „cp“ erstellt eine Kopie (Original bleibt!), während „mv“ eine Datei wirklich umzieht.',
    whyItMatters: 'Rechts im Baum leuchten neue und kopierte Dateien sofort grün auf.',
    demoLabel: '▶ Live vorführen: mkdir -p & cp',
    demoKey: 'demo_mkdir_cp',
  },
  {
    id: 'lt5-pipes',
    title: 'Schritt 4: Filtern mit grep & Pipe (|)',
    badge: '🔗 Pipes',
    targetSelector: '.lexicon-panel',
    explanation:
      'Mit einer Pipe „|“ kombinierst du Befehle wie LEGO-Steine: z. B. sucht „grep ERROR logs/server.log“ alle Fehlerzeilen und „wc -l“ zählt sie sofort.',
    whyItMatters: 'Im Befehls-Lexikon unten kannst du alle 33 Befehle anklicken und direkt testen!',
    demoLabel: '▶ Live vorführen: grep ERROR | wc -l',
    demoKey: 'demo_pipe',
  },
  {
    id: 'lt6-archives',
    title: 'Schritt 5: Archive & Kompression (tar, gzip, bzip2, xz)',
    badge: '📦 Archive',
    targetSelector: '#linux-mode-bar',
    explanation:
      'Im Tab „📦 Archive & Kompression“ lernst du den Unterschied zwischen Bündeln (tar = Umzugskarton) und Schrumpfen (gzip/bzip2/xz = Vakuumbeutel) – inklusive interaktivem tar-Baukasten und Größenvergleich!',
    whyItMatters: 'Archive packen und entpacken gehört täglich zu Backups, Log-Analyse und Software-Deployment.',
    demoLabel: '▶ Live vorführen: tar -czvf & -tzvf',
    demoKey: 'demo_archive',
  },
];
