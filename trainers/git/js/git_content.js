/**
 * Git-Trainer Quests (8), Guided Tour (7 steps), and Beginner Glossary (9 terms).
 */

export const GIT_GLOSSARY = [
  {
    id: 'working',
    term: 'Working Directory (Werkbank)',
    badge: '🛠️ Werkbank',
    simple: 'Die echten Dateien, die du gerade im Editor bearbeitest. Git merkt Änderungen, speichert sie aber noch nicht automatisch.',
    analogy: 'Deine Werkbank – hier bastelst und probierst du frei herum.',
    inApp: 'Zone 1 ganz links: Klicke auf Dateien, um sie zu bearbeiten.',
  },
  {
    id: 'staging',
    term: 'Staging Area (git add)',
    badge: '📦 Versandkarton',
    simple: 'Die Zwischenablage für deinen nächsten Commit. Nur was du per git add hineinlegst, landet im nächsten Schnappschuss.',
    analogy: 'Ein Karton, in den du bewusst legst, was zusammen verschickt werden soll.',
    inApp: 'Zone 2: Nach „git add“ wandern Dateikarten sichtbar hierher.',
  },
  {
    id: 'commit',
    term: 'Commit (Schnappschuss)',
    badge: '🔒 Tresor',
    simple: 'Ein dauerhaft gespeicherter Zustand deines Projekts mit eindeutiger ID (Hash, hier c1, c2 …) und Nachricht.',
    analogy: 'Ein datiertes Foto im Fotoalbum – du kannst jederzeit genau dorthin zurückkehren.',
    inApp: 'Jeder runde Knoten im Commit-Graph ist ein Commit.',
  },
  {
    id: 'branch',
    term: 'Branch (Entwicklungszweig)',
    badge: '🌿 Zweig',
    simple: 'Ein beweglicher Namens-Zeiger auf einen Commit. Ermöglicht das gefahrlose Ausprobieren neuer Features parallel zu main.',
    analogy: 'Ein paralleles Notizbuch für ein Experiment, ohne die saubere Reinschrift (main) anzufassen.',
    inApp: 'Die blauen/gelben Schilder (z. B. main, feature) über den Commit-Knoten.',
  },
  {
    id: 'head',
    term: 'HEAD',
    badge: '🧲 Standort-Magnet',
    simple: 'Zeigt immer an, auf welchem Branch (oder Commit) du gerade arbeitest.',
    analogy: 'Dein „Du bist hier“-Lesezeichen im Projekt.',
    inApp: 'Der gelbe Kreis & das gelbe Schild „HEAD→main“ im Commit-Graph.',
  },
  {
    id: 'merge',
    term: 'Merge & Konflikt',
    badge: '🔀 Zusammenführen',
    simple: 'Führt Änderungen aus einem anderen Branch wieder zusammen. Haben beide dieselbe Zeile geändert, entsteht ein Konflikt, den du kurz entscheidest.',
    analogy: 'Zwei Mitschüler schreiben denselben Absatz um – ihr wählt gemeinsam die beste Fassung aus.',
    inApp: 'Bei einem Konflikt erscheint automatisch der visuelle Konflikt-Löser mit 1-Klick-Auswahl.',
  },
  {
    id: 'revert',
    term: 'Revert vs. Reset',
    badge: '⏪ Zeitreise',
    simple: 'revert erstellt einen neuen Rückgängig-Commit (sicher im Team). reset schiebt den Branch-Zeiger zurück.',
    analogy: 'revert = Korrektur-Eintrag im Kassenbuch; reset = Seite herausreißen.',
    inApp: 'Teste git revert c2 vs. git reset --soft HEAD~1 und schau in den Graph!',
  },
  {
    id: 'rebase',
    term: 'Rebase',
    badge: '📐 Umhängen',
    simple: 'Hängt deine eigenen Commits wie Perlen sauber an die neueste Spitze eines anderen Branches.',
    analogy: 'Deine Notizzettel einfach ordentlich hinter das neueste Kapitel kleben.',
    inApp: 'Mit „git rebase main“ entsteht eine gerade Commit-Linie.',
  },
  {
    id: 'remote',
    term: 'Remote (origin / push / pull)',
    badge: '☁️ Cloud',
    simple: 'Die Kopie deines Repositories auf einem Server (z. B. GitHub/GitLab). push lädt hoch, pull holt Team-Änderungen herunter.',
    analogy: 'Das gemeinsame Cloud-Laufwerk eures Teams.',
    inApp: 'Das blaue Schild „☁ origin/main“ zeigt immer, auf welchem Stand die Cloud ist.',
  },
];

export const GIT_TOUR_STEPS = [
  {
    id: 'gt1-welcome',
    title: 'Willkommen im Git-Trainer!',
    badge: 'Werkbank → Cloud',
    targetSelector: '.zones-row',
    explanation:
      'Git besteht aus 4 einfachen Stationen: Werkbank (Working Dir) → Karton (Staging) → Tresor (Local Repo) → Cloud (Remote). Hier siehst du bei jedem Befehl live, was wohin wandert!',
    whyItMatters: 'Wer diese 4 Zonen im Kopf hat, versteht 90 % von Git mühelos.',
    demoLabel: null,
    demoKey: null,
  },
  {
    id: 'gt2-stage-commit',
    title: 'Schritt 1: Ändern → git add → git commit',
    badge: '📦 Staging',
    targetSelector: '#zone-staging',
    explanation:
      'Wenn du eine Datei auf der Werkbank bearbeitest, ist sie noch NICHT gesichert. Erst „git add“ legt sie in den Karton (Staging) und „git commit“ macht daraus den festen Schnappschuss.',
    whyItMatters: 'So kannst du gezielt entscheiden, welche Dateien zusammen in einen Commit gehören.',
    demoLabel: '▶ Live vorführen: edit + add + commit',
    demoKey: 'demo_first_commit',
  },
  {
    id: 'gt3-branch',
    title: 'Schritt 2: Branches & der HEAD-Magnet',
    badge: '🌿 Branching',
    targetSelector: '#graph-box',
    explanation:
      'Ein Branch ist nur ein beweglicher Zeiger. Mit „git switch -c feature“ erstellst du einen neuen Zweig und dein gelber HEAD-Magnet springt mit – main bleibt völlig sauber!',
    whyItMatters: 'Du kannst neue Ideen bauen, ohne jemals die funktionierende Hauptversion zu riskieren.',
    demoLabel: '▶ Live vorführen: Branch + Commit',
    demoKey: 'demo_branch',
  },
  {
    id: 'gt4-merge',
    title: 'Schritt 3: Zusammenführen (Merge)',
    badge: '🔀 Merge',
    targetSelector: '#graph-box',
    explanation:
      'Wenn dein Feature fertig ist, wechselst du zurück auf main und holst die Änderungen mit „git merge feature“ herein. Haben beide Branches neue Commits, entsteht ein orangefarbener Merge-Commit mit zwei Elternpfeilen.',
    whyItMatters: 'Im SVG-Graph siehst du sofort den Unterschied zwischen Fast-Forward und 3-Way-Merge.',
    demoLabel: '▶ Live vorführen: Zurück zu main & merge',
    demoKey: 'demo_merge',
  },
  {
    id: 'gt5-conflict',
    title: 'Schritt 4: Keine Angst vor Merge-Konflikten!',
    badge: '⚔️ Konflikt',
    targetSelector: '#conflict-box',
    explanation:
      'Ein Konflikt passiert nur, wenn zwei Branches exakt dieselbe Datei unterschiedlich verändert haben. Git stoppt höflich und lässt DICH entscheiden, welche Version behalten wird.',
    whyItMatters: 'Hier kannst du echte Konflikte völlig risikofrei üben und per 1 Klick lösen.',
    demoLabel: '▶ Konflikt-Übung vorbereiten',
    demoKey: 'demo_conflict',
  },
  {
    id: 'gt6-remote',
    title: 'Schritt 5: Teamarbeit mit origin (push & pull)',
    badge: '☁️ Remote',
    targetSelector: '#zone-remote',
    explanation:
      'Mit „git push“ schiebst du deine lokalen Commits in die Cloud (origin). Hat ein Teammitglied vorher gepusht, sagt Git dir Bescheid – und „git pull“ holt den neuen Stand sauber ab.',
    whyItMatters: 'Mit dem Button „☁ Team-Commit simulieren“ kannst du echte Team-Situationen üben!',
    demoLabel: '▶ Live vorführen: git push',
    demoKey: 'demo_push',
  },
];

export const GIT_QUESTS = [
  {
    id: 'g1-first-commit',
    title: '1. Erster Schnappschuss (add & commit)',
    goal: 'Bearbeite eine Datei auf der Werkbank, lege sie mit `git add` ins Staging und erstelle deinen ersten neuen Commit (`c2`).',
    hint: 'Tippe: `edit app.js "console.log(42);"` → `git add app.js` → `git commit -m "Update"`',
    check: (sb) => sb.commits.size >= 2 && sb.eventLog.some((e) => e.startsWith('git:commit:')),
  },
  {
    id: 'g2-branch-switch',
    title: '2. Neuen Branch erstellen & wechseln',
    goal: 'Erstelle einen neuen Branch (z. B. `feature`) und wechsle auf ihn (`git switch -c feature`).',
    hint: 'Tippe `git switch -c feature` und schau, wie der HEAD-Magnet hüpft!',
    check: (sb) => sb.branches.size >= 2 && sb.eventLog.some((e) => e.startsWith('git:switch_create:') || e.startsWith('git:branch:')),
  },
  {
    id: 'g3-feature-commit',
    title: '3. Auf dem Feature-Branch committen',
    goal: 'Erstelle auf einem anderen Branch als `main` eine neue Datei und committe sie dort.',
    hint: 'Auf deinem Feature-Branch: `edit login.js "// Login"` → `git add .` → `git commit -m "Login"`',
    check: (sb) => {
      const mainCid = sb.branches.get('main');
      for (const [b, cid] of sb.branches.entries()) {
        if (b !== 'main' && cid !== mainCid) return true;
      }
      return false;
    },
  },
  {
    id: 'g4-merge',
    title: '4. Branches zusammenführen (Merge)',
    goal: 'Wechsle zurück auf `main` (`git switch main`) und führe deinen Feature-Branch per `git merge <branch>` zusammen.',
    hint: 'Tippe `git switch main` und dann `git merge feature` (Name deines Branches).',
    check: (sb) =>
      sb.eventLog.some((e) => e.startsWith('git:merge_ff:') || e.startsWith('git:merge_3way:') || e.startsWith('git:merge_commit:')),
  },
  {
    id: 'g5-conflict-solve',
    title: '5. Merge-Konflikt erleben & lösen',
    goal: 'Löse einen echten Merge-Konflikt (z. B. über „⚔️ Konflikt-Szenario starten“ oder zwei Branches, die beide `app.js` ändern) und schließe mit `git commit` ab.',
    hint: 'Klicke oben auf „⚔️ Konflikt üben“, wähle links im Konflikt-Löser eine Lösung und tippe `git commit -m "Konflikt gelöst"`.',
    check: (sb) =>
      sb.eventLog.some((e) => e.startsWith('resolve_conflict:')) &&
      sb.eventLog.some((e) => e.startsWith('git:merge_commit:')),
  },
  {
    id: 'g6-revert-reset',
    title: '6. Zeitreise mit revert oder reset',
    goal: 'Mache einen Commit mit `git revert HEAD` (oder `git reset --soft HEAD~1`) kontrolliert rückgängig.',
    hint: 'Tippe `git revert HEAD` – im Graph entsteht ein sicherer Rückgängig-Commit!',
    check: (sb) => sb.eventLog.some((e) => e.startsWith('git:revert:') || e.startsWith('git:reset_')),
  },
  {
    id: 'g7-push',
    title: '7. Hochladen in die Cloud (git push)',
    goal: 'Synchronisiere deine neuen Commits auf `main` per `git push` mit `origin/main`.',
    hint: 'Wechsle auf `main` und tippe `git push`.',
    check: (sb) => sb.eventLog.some((e) => e.startsWith('git:push:')),
  },
  {
    id: 'g8-pull',
    title: '8. Team-Änderungen abholen (git pull)',
    goal: 'Simuliere eine Team-Änderung in der Cloud („☁ Team-Commit“) und hole sie mit `git pull` lokal ab.',
    hint: 'Klicke oben auf „☁ Team-Commit“ und tippe danach `git pull` in die Konsole.',
    check: (sb) => sb.eventLog.some((e) => e.startsWith('git:pull:')),
  },
];
