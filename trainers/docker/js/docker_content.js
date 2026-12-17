/**
 * Docker-Trainer Quests (8), Guided Tour (6 steps), and Beginner Glossary (9 terms).
 */

export const DOCKER_GLOSSARY = [
  {
    id: 'dockerfile',
    term: 'Dockerfile',
    badge: '📜 Rezeptkarte',
    simple: 'Eine Textdatei mit Schritt-für-Schritt-Bauanleitung (FROM, COPY, RUN, CMD), aus der Docker ein Image baut.',
    analogy: 'Das Kochrezept, das genau festlegt, welche Zutaten in welcher Reihenfolge hineinkommen.',
    inApp: 'Links oben kannst du das Dockerfile ansehen und mit docker build bauen.',
  },
  {
    id: 'image',
    term: 'Docker Image',
    badge: '🧊 Tiefkühl-Vorlage',
    simple: 'Eine fertige, unveränderliche Paket-Vorlage mit Code, Bibliotheken und Einstellungen. Besteht aus gestapelten Layern.',
    analogy: 'Wie ein fertig zubereitetes Tiefkühlgericht – du kannst daraus 1 oder 100 identische Container starten.',
    inApp: 'Unten links siehst du den Layer-Stapel jedes gebauten Images.',
  },
  {
    id: 'cache',
    term: 'Layer-Cache',
    badge: '⚡ CACHED',
    simple: 'Docker merkt sich unveränderte Bau-Schritte von oben nach unten. Nur ab der ersten geänderten Zeile wird neu gebaut.',
    analogy: 'Wenn du nur die Garnitur änderst, musst du nicht den gesamten Kuchen neu backen!',
    inApp: 'Klicke auf „app.js ändern“ und baue erneut: Obere Layer leuchten grün (CACHED ⚡)!',
  },
  {
    id: 'container',
    term: 'Container',
    badge: '🐳 Laufende Box',
    simple: 'Eine laufende, isolierte Instanz eines Images – wie eine eigene kleine Mini-Linux-Umgebung für genau eine App.',
    analogy: 'Wenn das Image die Klasse/Vorlage ist, ist der Container das laufende Objekt!',
    inApp: 'In der Mitte im Container-Hafen erscheinen alle laufenden und gestoppten Container.',
  },
  {
    id: 'ports',
    term: 'Port-Mapping (-p 8080:80)',
    badge: '🔌 Port-Tunnel',
    simple: 'Verbindet einen Port deines Rechners (Host, links) mit dem Port im Container (rechts). Ohne -p bleibt der Container von außen zu.',
    analogy: 'Ein geschütztes Rohr durch die Wand: localhost:8080 landet im Container auf Port 80.',
    inApp: 'Die gelbe Leitung zwischen „Dein Rechner“ und dem Container – teste sie mit „curl localhost:8080“!',
  },
  {
    id: 'volume',
    term: 'Volume (-v daten:/data)',
    badge: '🧊 Daten-Kühlschrank',
    simple: 'Dauerhafter Speicher außerhalb des Containers. Daten darin bleiben erhalten, selbst wenn der Container gelöscht wird.',
    analogy: 'Ein externer Kühlschrank: Auch wenn du die Küche (Container) erneuerst, bleiben alle Vorräte sicher.',
    inApp: 'Die blauen Volume-Boxen ganz rechts im Hafen.',
  },
  {
    id: 'network',
    term: 'Bridge-Netzwerk',
    badge: '🌐 Container-Netz',
    simple: 'Ein privates virtuelles Netzwerk, in dem sich Container automatisch über ihren Container-Namen (z. B. db) erreichen können.',
    analogy: 'Ein internes Haus-Telefonnetz zwischen Webapp und Datenbank.',
    inApp: 'Mit „docker network create app-net“ + „--network app-net“ klappt „docker exec web ping db“!',
  },
  {
    id: 'compose',
    term: 'Docker Compose',
    badge: '🎼 Orchester',
    simple: 'Startet mehrere zusammengehörige Container (z. B. Webapp + MySQL + Volume + Netzwerk) mit einem einzigen Befehl.',
    analogy: 'Ein Dirigent, der alle Musiker gleichzeitig auf Kommando losspielen lässt.',
    inApp: 'Teste „docker compose up -d“ – sofort läuft der ganze Stack verbunden im Hafen!',
  },
];

export const DOCKER_TOUR_STEPS = [
  {
    id: 'dt1-welcome',
    title: 'Willkommen im Docker-Hafen!',
    badge: 'Rezept → Hafen',
    targetSelector: '.topbar',
    explanation:
      'Docker löst das „Auf meinem Rechner lief es aber!“-Problem: Ein Dockerfile (Rezept) wird zu einem Image (Vorlage) gebaut, und daraus startest du isolierte Container (laufende Apps).',
    whyItMatters: 'Hier siehst du Layer-Cache, Port-Tunnel und Volumes als echte Grafik – 100 % sicher im Browser!',
    demoLabel: null,
    demoKey: null,
  },
  {
    id: 'dt2-build',
    title: 'Schritt 1: Dockerfile → Image-Layer (docker build)',
    badge: '🧊 Image-Layer',
    targetSelector: '#layers-panel',
    explanation:
      'Jede Zeile im Dockerfile erzeugt einen Layer im Image. Wenn du danach nur app.js änderst und neu baust, bleiben alle oberen Layer grün im Cache (CACHED ⚡) – das spart Minuten!',
    whyItMatters: 'Deshalb kopiert man package.json & npm install immer VOR dem eigenen App-Code.',
    demoLabel: '▶ Live vorführen: docker build + Cache-Hit',
    demoKey: 'demo_build_cache',
  },
  {
    id: 'dt3-ports',
    title: 'Schritt 2: Container & Port-Tunnel (-p 8080:80)',
    badge: '🔌 Port-Tunnel',
    targetSelector: '#harbor-box',
    explanation:
      'Ein Container ist eine abgeschottete Box. Erst wenn du mit „-p 8080:80“ einen Port-Tunnel öffnest, leuchtet die gelbe Leitung auf und „curl localhost:8080“ erreicht deine App!',
    whyItMatters: 'Ohne -p prallen Browser-Anfragen an der Container-Wand ab.',
    demoLabel: '▶ Live vorführen: run -p 8080:80 + curl',
    demoKey: 'demo_run_port',
  },
  {
    id: 'dt4-volumes',
    title: 'Schritt 3: Daten retten mit Volumes (-v)',
    badge: '🧊 Volumes',
    targetSelector: '#harbor-box',
    explanation:
      'Löschst du einen Container (docker rm), sind Daten DARIN weg. Hängst du aber ein Volume (-v daten:/data) an, landen die Dateien im blauen Speicher rechts und überleben jeden Neustart!',
    whyItMatters: 'Datenbanken in Docker MÜSSEN immer ein Volume nutzen.',
    demoLabel: '▶ Live vorführen: Volume überlebt docker rm!',
    demoKey: 'demo_volume',
  },
  {
    id: 'dt5-compose',
    title: 'Schritt 4: Alles zusammen mit Docker Compose',
    badge: '🎼 Compose',
    targetSelector: '#console-form',
    explanation:
      'Statt 5 lange Einzelbefehle zu tippen, startet „docker compose up -d“ Webapp, MySQL-Datenbank, Volume und internes Netzwerk auf einen Schlag.',
    whyItMatters: 'So arbeiten echte Entwicklungsteams im Alltag!',
    demoLabel: '▶ Live vorführen: docker compose up -d',
    demoKey: 'demo_compose',
  },
];

export const DOCKER_QUESTS = [
  {
    id: 'd1-build',
    title: '1. Erstes Image bauen (docker build)',
    goal: 'Baue aus dem Dockerfile links dein erstes Image `meine-app` (`docker build -t meine-app .`).',
    hint: 'Tippe `docker build -t meine-app .` in die Konsole.',
    check: (sb) => sb.images.has('meine-app'),
  },
  {
    id: 'd2-cache',
    title: '2. Layer-Cache live erleben',
    goal: 'Ändere den App-Code („✎ app.js v+1“) und baue `meine-app` erneut – beobachte, wie die oberen 4 Layer `CACHED ⚡` bleiben!',
    hint: 'Klicke oben rechts in der Leiste auf „✎ app.js v+1“ und tippe wieder `docker build -t meine-app .`.',
    check: (sb) => sb.eventLog.some((e) => e.includes(':cached=') && !e.endsWith(':cached=0')),
  },
  {
    id: 'd3-run-port',
    title: '3. Container mit Port-Tunnel starten',
    goal: 'Starte einen Container aus `meine-app` mit offenem Port `-p 8080:80` und teste ihn mit `curl localhost:8080`.',
    hint: 'Tippe `docker run -d -p 8080:80 --name web meine-app` und danach `curl localhost:8080`.',
    check: (sb) => sb.eventLog.some((e) => e.startsWith('http_ok:8080:')),
  },
  {
    id: 'd4-logs-ps',
    title: '4. Laufende Container & Logs prüfen',
    goal: 'Liste laufende Container mit `docker ps` auf und lies Logs mit `docker logs <name>`.',
    hint: 'Tippe `docker ps` und dann `docker logs web` (oder den Namen deines Containers).',
    check: (sb) => sb.eventLog.includes('docker:ps') && sb.eventLog.some((e) => e.startsWith('docker:logs:')),
  },
  {
    id: 'd5-volume-persist',
    title: '5. Volume überlebt docker rm!',
    goal: 'Starte einen Container mit Volume (`-v meinvol:/data`), schreibe eine Datei hinein (`docker exec <name> write test.txt "Hi"`), lösche den Container (`docker rm -f <name>`) und prüfe, dass `meinvol` noch da ist!',
    hint: '1. `docker run -d -v meinvol:/data --name v1 meine-app`  2. `docker exec v1 write test.txt "Hi"`  3. `docker rm -f v1`',
    check: (sb) =>
      sb.eventLog.some((e) => e.startsWith('write_volume:')) &&
      sb.eventLog.some((e) => e.startsWith('docker:rm:') && !e.endsWith(':vol=none')),
  },
  {
    id: 'd6-network',
    title: '6. Eigenes Container-Netzwerk',
    goal: 'Erstelle ein eigenes Netzwerk (`docker network create schul-net`), starte zwei Container darin und pinge den zweiten per Namen (`docker exec ... ping ...`).',
    hint: '1. `docker network create schul-net`  2. `docker run -d --network schul-net --name db mysql:8`  3. `docker run -d --network schul-net --name api meine-app`  4. `docker exec api ping db`',
    check: (sb) => sb.eventLog.some((e) => e.startsWith('docker:net_ping_ok:')),
  },
  {
    id: 'd7-stop-rm',
    title: '7. Container sauber stoppen',
    goal: 'Stoppe mindestens einen laufenden Container gezielt mit `docker stop <name>`.',
    hint: 'Tippe z. B. `docker stop web`.',
    check: (sb) => sb.eventLog.some((e) => e.startsWith('docker:stop:')),
  },
  {
    id: 'd8-compose',
    title: '8. Multi-Container-Stack mit Compose',
    goal: 'Starte das komplette Orchester (Webapp + MySQL + Volume + Netzwerk) mit `docker compose up -d`.',
    hint: 'Tippe `docker compose up -d` in die Konsole!',
    check: (sb) => sb.eventLog.includes('docker:compose_up'),
  },
];
