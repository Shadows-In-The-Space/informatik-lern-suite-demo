/**
 * Versioned localStorage progress tracker shared by the Hub Portal and all 13 Trainers.
 * Includes pedagogical learning-path metadata and hardened JSON Export / Import.
 * Safe in both browser (localStorage) and Node.js test environments (in-memory fallback).
 */

export const STORAGE_KEY = 'informatik_lern_suite_progress_v1';
export const MAX_IMPORT_BYTES = 65536;

export const SUITE_TRAINERS = [
  {
    id: 'numbers',
    order: 1,
    level: 'Einstieg',
    category: 'grundlagen',
    title: 'Zahlensysteme & Datengrößen',
    badge: '0x',
    plainDesc: 'Wie speichert ein Computer Zahlen, Umlaute & Dateigrößen? Mit 8 anklickbaren Lichtschaltern sofort klar!',
    subtitle: '8-Bit-Lichtschalter, Dez/Bin/Hex/Oktal, 4-Bit-Nibbles, Bit-Logik (AND/OR/XOR/NOT), ASCII vs. UTF-8 Bytes & KB vs. KiB / Transferzeit (IHK AP1)',
    metaphor: 'Eine Lagermenge, drei Anzeigen',
    href: 'trainers/numbers/index.html',
    nextId: 'linux',
    totalQuests: 8,
    accent: '#4f46e5',
    badgeFg: '#ffffff',
  },
  {
    id: 'linux',
    order: 2,
    level: 'Einstieg',
    category: 'grundlagen',
    title: 'Linux Terminal Trainer',
    badge: '$_',
    plainDesc: 'Sicher durch Ordner navigieren, Dateien kopieren, Archive packen & suchen – mit sichtbarem Ordnerbaum und Live-Befehlshilfe.',
    subtitle: 'Verzeichnisbaum, relative/absolute Pfade, Archive (tar/gzip/bzip2/xz/zip) & 33 Bash-Befehle (inkl. Video, Podcast & Poster)',
    metaphor: 'Haus & Zimmer',
    href: 'trainers/linux/index.html',
    nextId: 'permissions',
    totalQuests: 10,
    accent: '#0369a1',
    badgeFg: '#ffffff',
  },
  {
    id: 'permissions',
    order: 3,
    level: 'Einstieg',
    category: 'grundlagen',
    title: 'Linux Rechte-Trainer',
    badge: 'rwx',
    plainDesc: 'Wer darf welche Datei lesen, ändern oder ausführen? Mit Bürogebäude-Bild, Punktekarte (4-2-1) & Live-Türsteher.',
    subtitle: 'ls -l Anatomie, r/w/x (Datei vs. Ordner), Oktal 4-2-1, chmod/chown/chgrp, First-Match-Wins, SUID/SGID/Sticky, umask & 7 Medien',
    metaphor: 'Bürogebäude, Hausausweise & Aktenschränke',
    href: 'trainers/permissions/index.html',
    nextId: 'network',
    totalQuests: 10,
    accent: '#047857',
    badgeFg: '#ffffff',
  },
  {
    id: 'network',
    order: 4,
    level: 'Aufbau',
    category: 'grundlagen',
    title: 'Netzwerk- & Subnetting-Trainer',
    badge: 'NET',
    plainDesc: 'Wie finden Datenpakete den richtigen Computer? IPv4-Adressen, Subnetze, Router, DNS & Firewall wie eine Hauspost.',
    subtitle: 'IPv4 & CIDR (/0–/32), Subnetz-Zerleger (/24 → /26), Hauspost-Router & DNS, TCP 3-Wege-Handshake vs. UDP & geordnete Firewall',
    metaphor: 'Die Hauspost eines Betriebs',
    href: 'trainers/network/index.html',
    nextId: 'webdev',
    totalQuests: 8,
    accent: '#0369a1',
    badgeFg: '#ffffff',
  },
  {
    id: 'webdev',
    order: 5,
    level: 'Einstieg',
    category: 'devops',
    title: 'Webentwicklung-Trainer',
    badge: '</>',
    plainDesc: 'Schalte Design (CSS), Baukasten (Bootstrap) und Interaktion (JS) einzeln an und aus – und sieh live, was passiert.',
    subtitle: 'HTML, CSS Box-Model, Flexbox, Bootstrap 12-Spalten-Grid & JavaScript DOM-Events',
    metaphor: 'Skelett + Kleidung + Muskeln + Baukasten',
    href: 'trainers/webdev/index.html',
    nextId: 'programming',
    totalQuests: 8,
    accent: '#7e22ce',
    badgeFg: '#ffffff',
  },
  {
    id: 'programming',
    order: 6,
    level: 'Aufbau',
    category: 'ihk',
    title: 'Programmier- & Algorithmen-Trainer (IHK)',
    badge: 'ALG',
    plainDesc: 'Schritt für Schritt in Zeitlupe verstehen, wie Programme denken, sortieren, Wege finden und Fehler jagen.',
    subtitle: 'PAP/Struktogramm, Schreibtischtest („Selbst raten“), Arrays/Listen, 2D, Stack/Queue/BST, Bubblesort, A-Stern (A*) & Bug-Jagd',
    metaphor: 'Schubladen · Cola/Fanta-Glas · Schatzkarte mit Kompass',
    href: 'trainers/programming/index.html',
    nextId: 'oop',
    totalQuests: 12,
    accent: '#1d4ed8',
    badgeFg: '#ffffff',
  },
  {
    id: 'oop',
    order: 7,
    level: 'Aufbau',
    category: 'ihk',
    title: 'OOP Fahrzeug-Fabrik',
    badge: 'OOP',
    plainDesc: 'Aus Bauplänen (Klassen) echte Fahrzeuge (Objekte) bauen – und Vererbung, Override & Kapselung direkt erleben.',
    subtitle: 'Klassen, Objekte, Vererbung, Override, super(), Kapselung, Polymorphie (Python/JS/Java/C#)',
    metaphor: 'Bauplan & Teststrecke',
    href: 'trainers/oop/index.html',
    nextId: 'mysql',
    totalQuests: 8,
    accent: '#c2410c',
    badgeFg: '#ffffff',
  },
  {
    id: 'mysql',
    order: 8,
    level: 'Aufbau',
    category: 'ihk',
    title: 'MySQL- / SQL-Trainer',
    badge: 'SQL',
    plainDesc: 'Tabellen verknüpfen, filtern und zählen – mit sichtbarer Schritt-für-Schritt-Pipeline statt Blackbox.',
    subtitle: 'Schul-AGs Datenbank, Live-SQL-Pipeline, INNER/LEFT JOIN, GROUP BY, FK, Transaktionen & Index',
    metaphor: 'Schul-AGs & Tabellen-Netz',
    href: 'trainers/mysql/index.html',
    nextId: 'git',
    totalQuests: 8,
    accent: '#047857',
    badgeFg: '#ffffff',
  },
  {
    id: 'git',
    order: 9,
    level: 'Aufbau',
    category: 'devops',
    title: 'Git-Trainer',
    badge: 'GIT',
    plainDesc: 'Änderungen sicher speichern, Zweige testen und Konflikte ohne Angst lösen – in 4 übersichtlichen Stationen.',
    subtitle: 'Staging, Commits, Branches, HEAD, Merge, Konflikte, Rebase, Reset & Remote',
    metaphor: 'Werkbank → Karton → Tresor → Cloud',
    href: 'trainers/git/index.html',
    nextId: 'docker',
    totalQuests: 8,
    accent: '#be123c',
    badgeFg: '#ffffff',
  },
  {
    id: 'docker',
    order: 10,
    level: 'Vertiefung',
    category: 'devops',
    title: 'Docker-Trainer',
    badge: 'DOC',
    plainDesc: 'Wie laufen Programme auf jedem Rechner identisch? Rezepte (Dockerfiles), Container-Hafen, Ports & Daten-Speicher.',
    subtitle: 'Dockerfile, Image-Layer-Cache, Container, Port-Tunnel, Volumes, Netzwerke & Compose',
    metaphor: 'Rezept → Vorlage → Küche → Hafen',
    href: 'trainers/docker/index.html',
    nextId: 'crypto',
    totalQuests: 8,
    accent: '#0369a1',
    badgeFg: '#ffffff',
  },
  {
    id: 'crypto',
    order: 11,
    level: 'Aufbau',
    category: 'ihk',
    title: 'Kryptografie-Trainer (IT-Sicherheit)',
    badge: 'KEY',
    plainDesc: 'Geheimnisse schützen, Unterschriften prüfen und HTTPS verstehen – während Spion Eve live im Netz mitliest.',
    subtitle: 'Cäsar/XOR/AES (ECB vs. CBC), Mini-RSA, Diffie-Hellman Farbmischen, echtes SHA-256 + Salt, Digitale Signatur & HTTPS/TLS',
    metaphor: 'Briefkasten · Farbmischen · Smoothie-Mixer · Wachssiegel',
    href: 'trainers/crypto/index.html',
    nextId: 'ai-kompetenz',
    totalQuests: 10,
    accent: '#b45309',
    badgeFg: '#ffffff',
  },
  {
    id: 'ai-kompetenz',
    order: 12,
    level: 'Einstieg',
    category: 'ki',
    title: 'KI-Kompetenz, JSON, APIs & n8n',
    badge: 'KI',
    plainDesc: 'KI rechtssicher im Büro nutzen (EU AI Act & DSGVO), JSON lesen, API-Keys schützen und sichere n8n-Abläufe bauen.',
    subtitle: 'EU AI Act (Art. 4 & 4 Risikoklassen), DSGVO-Maskierung, LLMs/Tokens/Halluzination/Injection, JSON-Werkstatt, API-Keys & n8n-Sandbox',
    metaphor: 'Kundendienst-Entwurf & Sicherheitsnetz',
    href: 'trainers/ai-kompetenz/index.html',
    nextId: 'agentic-coding',
    totalQuests: 8,
    accent: '#be185d',
    badgeFg: '#ffffff',
  },
  {
    id: 'agentic-coding',
    order: 13,
    level: 'Vertiefung',
    category: 'ki',
    title: 'Agentic Coding & CLI-Harnesses',
    badge: 'AGT',
    plainDesc: 'Wie arbeiten Coding-Agenten sicher mit Werkzeugen? Read-Only-Diagnose, MCP, Skills, Plugins, Hermes & OpenCode.',
    subtitle: 'Agent-Loop & Schrittbudget, Read-Only vs. Build-Sandbox, MCP vs. Skill (SKILL.md) vs. Plugin vs. AGENTS.md, Hermes & OpenCode',
    metaphor: 'Reparaturauftrag in der Werkstatt',
    href: 'trainers/agentic-coding/index.html',
    nextId: null,
    totalQuests: 8,
    accent: '#0f766e',
    badgeFg: '#ffffff',
  },
];

const TRAINER_BY_ID = new Map(SUITE_TRAINERS.map((t) => [t.id, t]));

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

function getDefaultStorage() {
  try {
    if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
      return globalThis.localStorage;
    }
  } catch {
    // fallback
  }
  return createMemoryStorage();
}

export class ProgressStore {
  constructor(storage = null) {
    this.storage = storage || getDefaultStorage();
  }

  load() {
    try {
      const raw = this.storage.getItem(STORAGE_KEY);
      if (!raw) return { version: 1, trainers: {} };
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || typeof parsed.trainers !== 'object') {
        return { version: 1, trainers: {} };
      }
      return { version: 1, trainers: parsed.trainers };
    } catch {
      return { version: 1, trainers: {} };
    }
  }

  save(data) {
    try {
      this.storage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, trainers: data.trainers || {} }));
      return true;
    } catch {
      return false;
    }
  }

  getCompleted(trainerId) {
    const data = this.load();
    const list = data.trainers[trainerId];
    return Array.isArray(list) ? Array.from(new Set(list)) : [];
  }

  setCompleted(trainerId, questIds) {
    const data = this.load();
    const unique = Array.from(new Set(Array.from(questIds || []).map(String))).sort();
    data.trainers[trainerId] = unique;
    this.save(data);
    return unique;
  }

  markQuestDone(trainerId, questId) {
    const cur = new Set(this.getCompleted(trainerId));
    cur.add(String(questId));
    return this.setCompleted(trainerId, cur);
  }

  resetTrainer(trainerId) {
    const data = this.load();
    data.trainers[trainerId] = [];
    this.save(data);
  }

  resetAll() {
    try {
      this.storage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }

  exportProgressJson() {
    const data = this.load();
    const cleanTrainers = {};
    for (const t of SUITE_TRAINERS) {
      const list = Array.isArray(data.trainers[t.id]) ? Array.from(new Set(data.trainers[t.id].map(String))).sort() : [];
      if (list.length > 0) cleanTrainers[t.id] = list.slice(0, t.totalQuests);
    }
    return JSON.stringify({
      format: 'informatik-lern-suite-progress',
      version: 1,
      exportedAt: new Date().toISOString(),
      trainers: cleanTrainers,
    }, null, 2);
  }

  /**
   * Red-Team hardened import validator: enforces size cap, schema version,
   * known trainer IDs, valid string quest IDs and count bounds without mutating state.
   */
  validateImportProgressJson(rawText) {
    const str = String(rawText ?? '');
    const byteLen = new TextEncoder().encode(str).length;
    if (byteLen === 0 || byteLen > MAX_IMPORT_BYTES) {
      return { ok: false, error: `Importdatei ist leer oder zu groß (Limit: ${MAX_IMPORT_BYTES} Bytes).` };
    }
    let parsed;
    try {
      parsed = JSON.parse(str);
    } catch {
      return { ok: false, error: 'Die ausgewählte Datei ist kein gültiges JSON.' };
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, error: 'Ungültiges Dateiformat: JSON-Objekt erwartet.' };
    }
    if (parsed.format !== 'informatik-lern-suite-progress') {
      return { ok: false, error: 'Unbekanntes Dateiformat (erwartet format: "informatik-lern-suite-progress").' };
    }
    if (parsed.version !== 1 || !parsed.trainers || typeof parsed.trainers !== 'object' || Array.isArray(parsed.trainers)) {
      return { ok: false, error: 'Unbekannte Version oder fehlendes "trainers"-Objekt (erwartet version: 1).' };
    }

    const sanitized = {};
    let totalQuestsImported = 0;
    let trainersWithProgress = 0;
    const ignoredTrainers = [];

    for (const [trainerId, list] of Object.entries(parsed.trainers)) {
      const meta = TRAINER_BY_ID.get(trainerId);
      if (!meta) {
        ignoredTrainers.push(trainerId);
        continue;
      }
      if (!Array.isArray(list)) {
        return { ok: false, error: `Ungültige Quest-Liste bei Trainer "${trainerId}".` };
      }
      const cleaned = [];
      for (const item of list) {
        if (typeof item !== 'string' || !/^[a-zA-Z0-9_-]{1,40}$/.test(item.trim())) {
          return { ok: false, error: `Ungültiger Quest-Eintrag bei Trainer "${trainerId}".` };
        }
        cleaned.push(item.trim());
      }
      const validIds = Array.from(new Set(cleaned)).sort().slice(0, meta.totalQuests);
      if (validIds.length > 0) {
        sanitized[trainerId] = validIds;
        totalQuestsImported += validIds.length;
        trainersWithProgress += 1;
      }
    }

    return {
      ok: true,
      data: { version: 1, trainers: sanitized },
      preview: {
        totalQuestsImported,
        trainersWithProgress,
        ignoredTrainers,
      },
    };
  }

  applyValidatedImport(validationResult) {
    if (!validationResult?.ok || !validationResult.data) {
      return { ok: false, error: 'Import wurde nicht vorab validiert.' };
    }
    const saved = this.save(validationResult.data);
    if (!saved) {
      return { ok: false, error: 'Browser-Speicher (localStorage) hat das Schreiben abgelehnt.' };
    }
    return { ok: true };
  }

  getSummary() {
    const data = this.load();
    let doneTotal = 0;
    let questTotal = 0;
    const perTrainer = SUITE_TRAINERS.map((t) => {
      const doneList = Array.isArray(data.trainers[t.id])
        ? Array.from(new Set(data.trainers[t.id]))
        : [];
      const done = Math.min(t.totalQuests, doneList.length);
      doneTotal += done;
      questTotal += t.totalQuests;
      return {
        ...t,
        doneCount: done,
        pct: t.totalQuests > 0 ? Math.round((done / t.totalQuests) * 100) : 0,
      };
    });
    return {
      doneTotal,
      questTotal,
      overallPct: questTotal > 0 ? Math.round((doneTotal / questTotal) * 100) : 0,
      trainers: perTrainer,
    };
  }
}

export const defaultProgress = new ProgressStore();
