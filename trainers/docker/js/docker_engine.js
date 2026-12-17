/**
 * Deterministic in-memory Docker & Docker Compose Simulator.
 * Models Dockerfile -> Image Layers (with real prefix caching!) -> Containers,
 * Host Port Tunnels (-p), Persistent Volumes (-v), Bridge Networks, and Compose.
 */

export const DEFAULT_DOCKERFILE = `FROM node:22-alpine
WORKDIR /app
COPY package.json .
RUN npm install
COPY app.js .
EXPOSE 80
CMD ["node", "app.js"]`;

function simpleHash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).slice(0, 6);
}

export class DockerSandbox {
  constructor() {
    this.undoStack = [];
    this.reset();
  }

  reset() {
    this.dockerfile = DEFAULT_DOCKERFILE;
    this.appCodeVersion = 1;
    this.layerCache = new Set();
    this.images = new Map([
      [
        'nginx:alpine',
        {
          tag: 'nginx:alpine',
          sizeMb: 42,
          layers: [
            { instr: 'FROM alpine:3.20', hash: 'a10f2c', cached: true },
            { instr: 'RUN apk add nginx', hash: 'b29e41', cached: true },
            { instr: 'EXPOSE 80', hash: 'c8810a', cached: true },
          ],
        },
      ],
      [
        'mysql:8',
        {
          tag: 'mysql:8',
          sizeMb: 210,
          layers: [
            { instr: 'FROM oraclelinux:9', hash: 'd4019e', cached: true },
            { instr: 'RUN install mysql-server', hash: 'e772bc', cached: true },
            { instr: 'EXPOSE 3306', hash: 'f1290d', cached: true },
          ],
        },
      ],
    ]);
    this.containers = new Map();
    this.volumes = new Map(); // volName -> { name, files: { ... } }
    this.networks = new Map([['bridge', { name: 'bridge', driver: 'bridge', isDefault: true }]]);
    this.nextContNum = 1;
    this.composeActive = false;
    this.lastHttpResult = null;
    this.undoStack = [];
    this.eventLog = [];
    this.history = [];
  }

  snapshot() {
    return {
      dockerfile: this.dockerfile,
      appCodeVersion: this.appCodeVersion,
      layerCache: Array.from(this.layerCache),
      images: Array.from(this.images.entries()).map(([k, v]) => [k, structuredClone(v)]),
      containers: Array.from(this.containers.entries()).map(([k, v]) => [k, structuredClone(v)]),
      volumes: Array.from(this.volumes.entries()).map(([k, v]) => [k, structuredClone(v)]),
      networks: Array.from(this.networks.entries()).map(([k, v]) => [k, structuredClone(v)]),
      nextContNum: this.nextContNum,
      composeActive: this.composeActive,
      lastHttpResult: structuredClone(this.lastHttpResult),
      eventLog: [...this.eventLog],
    };
  }

  pushSnapshot(snap) {
    this.undoStack.push(snap);
    if (this.undoStack.length > 40) this.undoStack.shift();
  }

  restoreSnapshot(snap) {
    this.dockerfile = snap.dockerfile;
    this.appCodeVersion = snap.appCodeVersion;
    this.layerCache = new Set(snap.layerCache);
    this.images = new Map(snap.images.map(([k, v]) => [k, structuredClone(v)]));
    this.containers = new Map(snap.containers.map(([k, v]) => [k, structuredClone(v)]));
    this.volumes = new Map(snap.volumes.map(([k, v]) => [k, structuredClone(v)]));
    this.networks = new Map(snap.networks.map(([k, v]) => [k, structuredClone(v)]));
    this.nextContNum = snap.nextContNum;
    this.composeActive = snap.composeActive;
    this.lastHttpResult = structuredClone(snap.lastHttpResult);
    this.eventLog = [...snap.eventLog];
  }

  undo() {
    if (this.undoStack.length === 0) return false;
    this.restoreSnapshot(this.undoStack.pop());
    return true;
  }

  bumpAppCode() {
    const snap = this.snapshot();
    this.appCodeVersion++;
    this.eventLog.push(`app_code_changed:v${this.appCodeVersion}`);
    this.pushSnapshot(snap);
    return {
      ok: true,
      output: `app.js wurde auf Version v${this.appCodeVersion} geaendert!`,
      coach: 'Fuehre jetzt erneut "docker build -t meine-app ." aus und beobachte, wie die oberen Layer gruen (CACHED ⚡) bleiben!',
    };
  }

  testHttp(hostPort) {
    const port = Number(hostPort);
    for (const c of this.containers.values()) {
      if (c.status !== 'running') continue;
      const mapped = c.ports.find((p) => p.host === port);
      if (mapped) {
        this.lastHttpResult = { ok: true, port, container: c.name, containerPort: mapped.container };
        this.eventLog.push(`http_ok:${port}:${c.name}`);
        return {
          ok: true,
          output: `HTTP 200 OK von http://localhost:${port} ──▶ Tunnel in Container "${c.name}" (:${mapped.container})!`,
          coach: `Genau dafuer ist "-p ${port}:${mapped.container}" da: Der Port-Tunnel leitet Browser-Anfragen von deinem Rechner direkt in den isolierten Container!`,
        };
      }
    }
    this.lastHttpResult = { ok: false, port };
    this.eventLog.push(`http_blocked:${port}`);
    return {
      ok: false,
      error: `Verbindung zu http://localhost:${port} abgelehnt (kein offener Port-Tunnel)!`,
      coach: `Container sind von aussen standardmaessig abgeschottet. Starte einen Container mit "-p ${port}:80", um den Tunnel zu oeffnen!`,
    };
  }

  writeDataInContainer(containerName, filename, text) {
    const c = this.containers.get(containerName);
    if (!c) return { ok: false, error: `Container "${containerName}" nicht gefunden.` };
    if (c.status !== 'running') return { ok: false, error: `Container "${containerName}" laeuft nicht.` };
    const snap = this.snapshot();
    if (c.volume) {
      const vol = this.volumes.get(c.volume.name);
      if (vol) {
        vol.files[filename] = text;
        c.logs.push(`[volume:${c.volume.name}] Gespeichert: ${c.volume.mountPath}/${filename}`);
        this.eventLog.push(`write_volume:${c.volume.name}:${filename}`);
        this.pushSnapshot(snap);
        return {
          ok: true,
          output: `Datei "${filename}" im persistenten Volume "${c.volume.name}" gespeichert!`,
          coach: `Diese Daten liegen im Daten-Kuehlschrank ausserhalb des Containers – sie ueberleben sogar "docker rm -f ${containerName}"!`,
        };
      }
    }
    c.ephemeralFiles[filename] = text;
    c.logs.push(`[ephemeral] Gespeichert: /tmp/${filename} (geht bei docker rm verloren!)`);
    this.eventLog.push(`write_ephemeral:${containerName}:${filename}`);
    this.pushSnapshot(snap);
    return {
      ok: true,
      output: `Datei "${filename}" nur IM Container "${containerName}" gespeichert (ohne Volume).`,
      coach: 'Achtung: Ohne Volume (-v) gehen diese Daten beim Loeschen des Containers verloren!',
    };
  }

  execute(rawLine) {
    const line = (rawLine || '').trim();
    if (!line) return { ok: true, output: '' };
    this.history.push(line);

    if (line === 'clear') return { ok: true, clear: true, output: '' };
    if (line === 'help') {
      return {
        ok: true,
        output: [
          'Verfuegbare Docker-Befehle:',
          '  docker build -t meine-app .               → Baut Image-Layer aus dem Dockerfile',
          '  docker images                             → Zeigt alle gebauten Images',
          '  docker run -d -p 8080:80 --name web meine-app  → Startet Container (+ Port-Tunnel)',
          '  docker run -d -v daten:/data --name db meine-app → Mit persistentem Volume',
          '  docker ps [-a]                            → Zeigt laufende (oder alle) Container',
          '  docker logs <name>                        → Zeigt Container-Logs',
          '  docker exec <name> write <datei> "<txt>"  → Schreibt Datei im Container/Volume',
          '  docker exec <name> ping <ziel>            → Prueft Netzwerk-Verbindung zwischen Containern',
          '  docker stop <name> / docker rm [-f] <name>→ Stoppt / loescht Container',
          '  docker volume create <name> / docker volume ls',
          '  docker network create <name> / docker network ls',
          '  docker compose up -d / docker compose down',
          '  curl localhost:8080                       → Testet den Port-Tunnel!',
        ].join('\n'),
      };
    }

    const curlM = line.match(/^curl\s+(?:http:\/\/)?localhost:(\d+)/i);
    if (curlM) return this.testHttp(curlM[1]);

    const tokens = line.match(/(?:[^\s"']+|"[^"]*"|'[^']*')+/g) || [];
    const clean = (t) => ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'")) ? t.slice(1, -1) : t);

    if (tokens[0] !== 'docker') {
      return {
        ok: false,
        error: `Befehl "${tokens[0]}" nicht erkannt.`,
        coach: 'Nutze "docker ..." (z. B. docker build -t meine-app .) oder "curl localhost:8080" oder tippe "help".',
      };
    }

    const sub = tokens[1];
    const args = tokens.slice(2).map(clean);

    switch (sub) {
      case 'build': {
        const tIdx = args.indexOf('-t');
        const tag = tIdx >= 0 && args[tIdx + 1] ? args[tIdx + 1] : 'meine-app:latest';
        const lines = this.dockerfile
          .split('\n')
          .map((l) => l.trim())
          .filter((l) => l && !l.startsWith('#'));
        if (lines.length === 0) return { ok: false, error: 'Dockerfile ist leer!' };

        const snap = this.snapshot();
        let chainKey = '';
        let cacheBroken = false;
        const layers = [];
        let cachedCount = 0;

        for (const instr of lines) {
          const salt = instr.includes('app.js') || instr.includes('COPY .') ? `:v${this.appCodeVersion}` : '';
          chainKey += `|${instr}${salt}`;
          const hash = simpleHash(chainKey);
          const isCached = !cacheBroken && this.layerCache.has(chainKey);
          if (!isCached) {
            cacheBroken = true;
            this.layerCache.add(chainKey);
          } else {
            cachedCount++;
          }
          layers.push({ instr, hash, cached: isCached });
        }

        this.images.set(tag, { tag, sizeMb: 68 + layers.length * 4, layers });
        this.eventLog.push(`docker:build:${tag}:cached=${cachedCount}`);
        this.pushSnapshot(snap);

        const out = layers
          .map((l, i) => `Step ${i + 1}/${layers.length}: ${l.instr}  [${l.cached ? 'CACHED ⚡' : 'NEU GEBAUT'} #${l.hash}]`)
          .join('\n');
        return {
          ok: true,
          output: `${out}\nErfolgreich gebaut: ${tag}`,
          coach: cachedCount > 0
            ? `Super! ${cachedCount} von ${layers.length} Layern kamen blitzschnell aus dem Cache – nur die geaenderten Zeilen ganz unten wurden neu gebaut!`
            : 'Alle Layer wurden frisch gestapelt! Aendere jetzt oben „app.js v+1“ und baue noch einmal, um das Layer-Caching live zu sehen.',
        };
      }

      case 'images': {
        const lines = ['IMAGE               GROESSE   LAYER'];
        for (const img of this.images.values()) {
          lines.push(`${img.tag.padEnd(20)}${(img.sizeMb + ' MB').padEnd(10)}${img.layers.length}`);
        }
        return { ok: true, output: lines.join('\n') };
      }

      case 'run': {
        let name = '';
        const ports = [];
        let volSpec = null;
        let network = 'bridge';
        const env = {};
        let imageTag = '';

        for (let i = 0; i < args.length; i++) {
          const a = args[i];
          if (a === '-d' || a === '-it' || a === '--rm') continue;
          if (a === '--name' && args[i + 1]) { name = args[++i]; continue; }
          if (a === '-p' && args[i + 1]) {
            const [h, c] = args[++i].split(':').map(Number);
            if (!h || !c) return { ok: false, error: 'Ungueltiges Port-Mapping. Nutze z. B. -p 8080:80' };
            ports.push({ host: h, container: c });
            continue;
          }
          if (a === '-v' && args[i + 1]) {
            const [vName, mPath] = args[++i].split(':');
            if (!vName || !mPath) return { ok: false, error: 'Ungueltiges Volume. Nutze z. B. -v daten:/data' };
            volSpec = { name: vName, mountPath: mPath };
            continue;
          }
          if ((a === '--network' || a === '--net') && args[i + 1]) { network = args[++i]; continue; }
          if (a === '-e' && args[i + 1]) {
            const [ek, ev] = args[++i].split('=');
            env[ek] = ev || '';
            continue;
          }
          if (!a.startsWith('-')) imageTag = a;
        }

        if (!imageTag) {
          return { ok: false, error: 'docker run: Image-Name fehlt!', coach: 'Beispiel: docker run -d -p 8080:80 --name web meine-app' };
        }
        if (!this.images.has(imageTag)) {
          return {
            ok: false,
            error: `Image "${imageTag}" lokal nicht gefunden.`,
            coach: `Baue das Image zuerst mit "docker build -t ${imageTag} ." (oder nutze nginx:alpine / mysql:8).`,
          };
        }
        if (!this.networks.has(network)) {
          return {
            ok: false,
            error: `Netzwerk "${network}" existiert noch nicht.`,
            coach: `Lege es zuerst mit "docker network create ${network}" an!`,
          };
        }
        // Check host port conflict
        for (const p of ports) {
          for (const existing of this.containers.values()) {
            if (existing.status === 'running' && existing.ports.some((ep) => ep.host === p.host)) {
              return {
                ok: false,
                error: `Host-Port ${p.host} ist bereits durch Container "${existing.name}" belegt!`,
                coach: `Waehle einen anderen Host-Port (z. B. -p ${p.host + 1}:80) oder stoppe "${existing.name}".`,
              };
            }
          }
        }

        const cName = name || `cont_${this.nextContNum++}`;
        if (this.containers.has(cName)) {
          return { ok: false, error: `Container-Name "${cName}" existiert bereits. Nutze einen anderen Namen oder loesche ihn mit docker rm -f ${cName}.` };
        }

        const snap = this.snapshot();
        if (volSpec && !this.volumes.has(volSpec.name)) {
          this.volumes.set(volSpec.name, { name: volSpec.name, files: {} });
        }
        const cont = {
          name: cName,
          image: imageTag,
          status: 'running',
          ports,
          volume: volSpec,
          network,
          env,
          ephemeralFiles: {},
          logs: [`[start] Container "${cName}" aus Image "${imageTag}" gestartet.`],
        };
        if (volSpec) {
          const existingFiles = Object.keys(this.volumes.get(volSpec.name).files);
          if (existingFiles.length > 0) {
            cont.logs.push(`[volume:${volSpec.name}] Vorhandene Daten sofort wieder da: ${existingFiles.join(', ')}!`);
          }
        }
        this.containers.set(cName, cont);
        this.eventLog.push(`docker:run:${cName}:ports=${ports.length}:vol=${volSpec ? volSpec.name : 'none'}:net=${network}`);
        this.pushSnapshot(snap);
        return {
          ok: true,
          output: `Container "${cName}" laeuft (Image: ${imageTag}${ports.length ? `, Port: ${ports.map((p) => `${p.host}->${p.container}`).join(',')}` : ''}${volSpec ? `, Volume: ${volSpec.name}` : ''}).`,
          coach: ports.length
            ? `Teste den offenen Port-Tunnel direkt mit "curl localhost:${ports[0].host}"!`
            : 'Hinweis: Ohne "-p" ist der Container von aussen nicht erreichbar – genau wie eine verschlossene Kuechentuer.',
        };
      }

      case 'ps': {
        const showAll = args.includes('-a');
        const lines = ['NAME           IMAGE              STATUS    PORTS         NETZWERK   VOLUME'];
        for (const c of this.containers.values()) {
          if (!showAll && c.status !== 'running') continue;
          const pStr = c.ports.map((p) => `${p.host}->${p.container}`).join(',') || '-';
          const vStr = c.volume ? c.volume.name : '-';
          lines.push(
            `${c.name.padEnd(15)}${c.image.padEnd(19)}${c.status.padEnd(10)}${pStr.padEnd(14)}${c.network.padEnd(11)}${vStr}`
          );
        }
        this.eventLog.push('docker:ps');
        return { ok: true, output: lines.join('\n') };
      }

      case 'logs': {
        const c = this.containers.get(args[0]);
        if (!c) return { ok: false, error: `Container "${args[0] || ''}" nicht gefunden.` };
        this.eventLog.push(`docker:logs:${c.name}`);
        return { ok: true, output: c.logs.join('\n') };
      }

      case 'exec': {
        const cName = args[0];
        const action = args[1];
        const c = this.containers.get(cName);
        if (!c) return { ok: false, error: `Container "${cName || ''}" nicht gefunden.` };
        if (c.status !== 'running') return { ok: false, error: `Container "${cName}" ist gestoppt.` };

        if (action === 'write' && args[2]) {
          return this.writeDataInContainer(cName, args[2], args.slice(3).join(' ') || 'Hallo Docker!');
        }
        if (action === 'ping' && args[2]) {
          const target = this.containers.get(args[2]);
          if (!target || target.status !== 'running') {
            return { ok: false, error: `Ziel-Container "${args[2]}" laeuft nicht.` };
          }
          if (c.network === 'bridge' || c.network !== target.network) {
            return {
              ok: false,
              error: `ping: "${args[2]}" nicht per Namen erreichbar (Netze: ${c.name}=${c.network}, ${target.name}=${target.network}).`,
              coach: 'Im Standard-Netz "bridge" gibt es kein automatisches Container-DNS. Verbinde beide ueber ein eigenes Netzwerk ("docker network create app-net" + "--network app-net")!',
            };
          }
          this.eventLog.push(`docker:net_ping_ok:${c.network}`);
          return {
            ok: true,
            output: `PING ${target.name} im Netzwerk "${c.network}": 64 bytes – 0.4ms OK!`,
            coach: `Genial! Ueber das eigene Bridge-Netzwerk "${c.network}" finden sich Container automatisch ueber ihren Namen!`,
          };
        }
        return {
          ok: false,
          error: 'Nutze z. B.: docker exec <name> write daten.txt "Hallo"  oder  docker exec <name> ping <ziel>',
        };
      }

      case 'stop': {
        const c = this.containers.get(args[0]);
        if (!c) return { ok: false, error: `Container "${args[0] || ''}" nicht gefunden.` };
        const snap = this.snapshot();
        c.status = 'exited';
        c.logs.push('[stop] Container gestoppt.');
        this.eventLog.push(`docker:stop:${c.name}`);
        this.pushSnapshot(snap);
        return { ok: true, output: `Container "${c.name}" gestoppt (mit "docker ps -a" noch sichtbar).` };
      }

      case 'rm': {
        const force = args.includes('-f');
        const cName = args.find((a) => !a.startsWith('-'));
        const c = this.containers.get(cName);
        if (!c) return { ok: false, error: `Container "${cName || ''}" nicht gefunden.` };
        if (c.status === 'running' && !force) {
          return {
            ok: false,
            error: `Container "${cName}" laeuft noch! Stoppe ihn erst mit "docker stop ${cName}" oder erzwinge mit "docker rm -f ${cName}".`,
          };
        }
        const snap = this.snapshot();
        const hadVol = c.volume ? c.volume.name : null;
        this.containers.delete(cName);
        this.eventLog.push(`docker:rm:${cName}:vol=${hadVol || 'none'}`);
        this.pushSnapshot(snap);
        return {
          ok: true,
          output: `Container "${cName}" geloescht.`,
          coach: hadVol
            ? `Container weg – aber dein Volume "${hadVol}" steht noch mit allen Daten im Daten-Kuehlschrank! Starte einen neuen Container mit -v ${hadVol}:/data.`
            : 'Container & alle nicht gemounteten Daten darin wurden entfernt (das Image bleibt als Vorlage unberuehrt).',
        };
      }

      case 'volume': {
        if (args[0] === 'ls') {
          const list = Array.from(this.volumes.values()).map(
            (v) => `  ${v.name} (Dateien: ${Object.keys(v.files).join(', ') || 'leer'})`
          );
          return { ok: true, output: list.length ? 'VOLUMES:\n' + list.join('\n') : '(Keine Volumes)' };
        }
        if (args[0] === 'create' && args[1]) {
          const snap = this.snapshot();
          if (!this.volumes.has(args[1])) this.volumes.set(args[1], { name: args[1], files: {} });
          this.eventLog.push(`docker:volume_create:${args[1]}`);
          this.pushSnapshot(snap);
          return { ok: true, output: `Volume "${args[1]}" angelegt.` };
        }
        return { ok: false, error: 'Nutze: docker volume ls  oder  docker volume create <name>' };
      }

      case 'network': {
        if (args[0] === 'ls') {
          return {
            ok: true,
            output: 'NETZWERKE:\n' + Array.from(this.networks.keys()).map((n) => `  ${n}`).join('\n'),
          };
        }
        if (args[0] === 'create' && args[1]) {
          const snap = this.snapshot();
          this.networks.set(args[1], { name: args[1], driver: 'bridge', isDefault: false });
          this.eventLog.push(`docker:net_create:${args[1]}`);
          this.pushSnapshot(snap);
          return { ok: true, output: `Bridge-Netzwerk "${args[1]}" erstellt.` };
        }
        return { ok: false, error: 'Nutze: docker network ls  oder  docker network create <name>' };
      }

      case 'compose': {
        if (args[0] === 'up') {
          for (const existing of this.containers.values()) {
            if (
              existing.name !== 'compose-web' &&
              existing.status === 'running' &&
              existing.ports.some((p) => p.host === 8080)
            ) {
              return {
                ok: false,
                error: `docker compose up fehlgeschlagen: Host-Port 8080 ist bereits durch "${existing.name}" belegt!`,
                coach: `Stoppe zuerst "${existing.name}" mit "docker stop ${existing.name}", bevor Compose Port 8080 nutzt.`,
              };
            }
          }
          const snap = this.snapshot();
          this.networks.set('compose-net', { name: 'compose-net', driver: 'bridge', isDefault: false });
          if (!this.volumes.has('db-data')) this.volumes.set('db-data', { name: 'db-data', files: { 'init.sql': 'CREATE TABLE ...' } });
          this.containers.set('compose-db', {
            name: 'compose-db',
            image: 'mysql:8',
            status: 'running',
            ports: [],
            volume: { name: 'db-data', mountPath: '/var/lib/mysql' },
            network: 'compose-net',
            env: { MYSQL_DATABASE: 'schule' },
            ephemeralFiles: {},
            logs: ['[compose] MySQL bereit auf compose-db:3306'],
          });
          this.containers.set('compose-web', {
            name: 'compose-web',
            image: this.images.has('meine-app') ? 'meine-app' : 'nginx:alpine',
            status: 'running',
            ports: [{ host: 8080, container: 80 }],
            volume: null,
            network: 'compose-net',
            env: { DB_HOST: 'compose-db' },
            ephemeralFiles: {},
            logs: ['[compose] Webapp gestartet und verbunden mit compose-db:3306'],
          });
          this.composeActive = true;
          this.eventLog.push('docker:compose_up');
          this.pushSnapshot(snap);
          return {
            ok: true,
            output: 'Docker Compose Stack gestartet!\n  + Netzwerk: compose-net\n  + Volume:   db-data\n  + Service:  compose-db (mysql:8)\n  + Service:  compose-web (Port 8080 -> 80)',
            coach: 'Mit EINEM Befehl "docker compose up -d" laufen Webapp, Datenbank, Volume und Netzwerk perfekt verdrahtet zusammen!',
          };
        }
        if (args[0] === 'down') {
          const snap = this.snapshot();
          this.containers.delete('compose-web');
          this.containers.delete('compose-db');
          this.composeActive = false;
          this.eventLog.push('docker:compose_down');
          this.pushSnapshot(snap);
          return { ok: true, output: 'Docker Compose Stack gestoppt & Container entfernt (Volume db-data bleibt erhalten!).' };
        }
        return { ok: false, error: 'Nutze: docker compose up -d  oder  docker compose down' };
      }

      default:
        return { ok: false, error: `docker: Unbekannter Befehl "${sub || ''}".`, coach: 'Tippe "help" fuer alle Docker-Befehle.' };
    }
  }
}
