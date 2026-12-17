/**
 * Built-in Vehicle Class Hierarchy for the OOP Visual Sandbox.
 *
 * Fahrzeug (abstract)
 *  ├── Auto -> Rennauto, Limousine, Cabrio
 *  ├── Motorrad -> Sportler, Enduro
 *  ├── Bus -> Linienbus, Reisebus
 *  └── LKW -> Sattelzug, Kipper
 */

export function createInitialClasses() {
  return [
    {
      name: 'Fahrzeug',
      parent: null,
      isAbstract: true,
      svgType: 'fahrzeug',
      description: 'Abstrakter Grund-Bauplan fuer alle Fahrzeuge. Kann nicht direkt gebaut werden, vererbt aber Basis-Attribute & Methoden.',
      attributes: [
        { name: 'marke', type: 'String', defaultValue: 'Generisch', isPrivate: false },
        { name: 'farbe', type: 'String', defaultValue: '#38bdf8', isPrivate: false },
        { name: 'geschwindigkeit', type: 'Number', defaultValue: 0, isPrivate: false },
        { name: 'motorAn', type: 'Boolean', defaultValue: false, isPrivate: false },
        { name: '_tankstand', type: 'Number', defaultValue: 50, isPrivate: true },
      ],
      methods: [
        {
          name: 'starten',
          params: [],
          isAbstract: true,
          usesSuper: false,
          summary: 'Abstrakte Methode – jede Kindklasse muss festlegen, wie sie startet!',
          action: { kind: 'abstract' },
        },
        {
          name: 'beschleunigen',
          params: ['delta'],
          isAbstract: false,
          usesSuper: false,
          summary: 'Erhoeht die Geschwindigkeit (standardmaessig +20 km/h) und verbraucht Sprit.',
          action: { kind: 'accelerate', defaultDelta: 20, maxSpeed: 160, fuelCost: 5, sound: 'Brumm!' },
        },
        {
          name: 'bremsen',
          params: [],
          isAbstract: false,
          usesSuper: false,
          summary: 'Verringert die Geschwindigkeit bis zum Stillstand (0 km/h).',
          action: { kind: 'brake', sound: 'Quietsch! 🛑' },
        },
        {
          name: 'tanken',
          params: ['liter'],
          isAbstract: false,
          usesSuper: false,
          summary: 'Sichere Methode (Setter) fuer das private Feld _tankstand (0–100 %).',
          action: { kind: 'refuel', defaultAmount: 25 },
        },
        {
          name: 'hupen',
          params: [],
          isAbstract: false,
          usesSuper: false,
          summary: 'Standard-Hupe aller Fahrzeuge.',
          action: { kind: 'sound', sound: 'Tuut! 📣' },
        },
      ],
    },

    // --- AUTO BRANCH ---
    {
      name: 'Auto',
      parent: 'Fahrzeug',
      isAbstract: false,
      svgType: 'auto',
      description: 'Vierrädriges Personenfahrzeug – erbt alles von Fahrzeug und konkretisiert starten() & hupen().',
      attributes: [
        { name: 'marke', type: 'String', defaultValue: 'VW Golf', isPrivate: false },
        { name: 'farbe', type: 'String', defaultValue: '#3b82f6', isPrivate: false },
        { name: 'tueren', type: 'Number', defaultValue: 4, isPrivate: false },
      ],
      methods: [
        {
          name: 'starten',
          params: [],
          isAbstract: false,
          usesSuper: false,
          summary: 'Startet den Automotor und schaltet das Abblendlicht ein.',
          action: { kind: 'start', sound: 'Brumm! Auto-Motor laeuft 🚗' },
        },
        {
          name: 'hupen',
          params: [],
          isAbstract: false,
          usesSuper: false,
          summary: 'Ueberschreibt die Standard-Hupe mit einer PKW-Hupe.',
          action: { kind: 'sound', sound: 'Moep Moep! 🚗' },
        },
      ],
    },
    {
      name: 'Rennauto',
      parent: 'Auto',
      isAbstract: false,
      svgType: 'rennauto',
      description: 'Hochleistungs-Auto: ueberschreibt starten() mit super() und beschleunigen() mit Turbo-Boost!',
      attributes: [
        { name: 'marke', type: 'String', defaultValue: 'Ferrari F8', isPrivate: false },
        { name: 'farbe', type: 'String', defaultValue: '#ef4444', isPrivate: false },
        { name: 'tueren', type: 'Number', defaultValue: 2, isPrivate: false },
        { name: 'turboAktiv', type: 'Boolean', defaultValue: false, isPrivate: false },
      ],
      methods: [
        {
          name: 'starten',
          params: [],
          isAbstract: false,
          usesSuper: true,
          summary: 'Ruft erst super().starten() (Auto) auf und aktiviert dann den Sport-Auspuff!',
          action: { kind: 'start', sound: 'WROOOM! 🏁 Rennmotor bruellt!' },
        },
        {
          name: 'beschleunigen',
          params: ['delta'],
          isAbstract: false,
          usesSuper: false,
          summary: 'Ueberschreibt Fahrzeug.beschleunigen(): +60 km/h (oder +95 mit Turbo) bis 320 km/h!',
          action: { kind: 'accelerate', defaultDelta: 60, turboBonus: 35, maxSpeed: 320, fuelCost: 12, sound: 'ZISCH! ⚡' },
        },
        {
          name: 'turboZuenden',
          params: [],
          isAbstract: false,
          usesSuper: false,
          summary: 'Schaltet den Turbo-Nachbrenner ein oder aus.',
          action: { kind: 'toggle', field: 'turboAktiv', onSound: 'TURBO AN! 🔥', offSound: 'Turbo aus.' },
        },
      ],
    },
    {
      name: 'Limousine',
      parent: 'Auto',
      isAbstract: false,
      svgType: 'limousine',
      description: 'Komfort-Auto mit ruhigem Start und zusaetzlicher Komfort-Funktion.',
      attributes: [
        { name: 'marke', type: 'String', defaultValue: 'Mercedes E-Klasse', isPrivate: false },
        { name: 'farbe', type: 'String', defaultValue: '#64748b', isPrivate: false },
        { name: 'komfortModus', type: 'Boolean', defaultValue: true, isPrivate: false },
      ],
      methods: [
        {
          name: 'massageSitz',
          params: [],
          isAbstract: false,
          usesSuper: false,
          summary: 'Schaltet den Komfort-Massagesitz um.',
          action: { kind: 'toggle', field: 'komfortModus', onSound: 'Komfort-Modus AN ✨', offSound: 'Komfort-Modus aus' },
        },
      ],
    },
    {
      name: 'Cabrio',
      parent: 'Auto',
      isAbstract: false,
      svgType: 'cabrio',
      description: 'Offenes Auto mit klappbarem Verdeck – ideal um zwei unabhängige Instanzen zu vergleichen!',
      attributes: [
        { name: 'marke', type: 'String', defaultValue: 'Mazda MX-5', isPrivate: false },
        { name: 'farbe', type: 'String', defaultValue: '#f59e0b', isPrivate: false },
        { name: 'tueren', type: 'Number', defaultValue: 2, isPrivate: false },
        { name: 'verdeckOffen', type: 'Boolean', defaultValue: false, isPrivate: false },
      ],
      methods: [
        {
          name: 'verdeckUmschalten',
          params: [],
          isAbstract: false,
          usesSuper: false,
          summary: 'Oeffnet oder schliesst das Verdeck nur an DIESER einen Instanz.',
          action: { kind: 'toggle', field: 'verdeckOffen', onSound: 'Verdeck offen! ☀️', offSound: 'Verdeck geschlossen' },
        },
      ],
    },

    // --- MOTORRAD BRANCH ---
    {
      name: 'Motorrad',
      parent: 'Fahrzeug',
      isAbstract: false,
      svgType: 'motorrad',
      description: 'Zweirad – leicht, wendig, eigene Methode wheelie().',
      attributes: [
        { name: 'marke', type: 'String', defaultValue: 'Yamaha MT-07', isPrivate: false },
        { name: 'farbe', type: 'String', defaultValue: '#a855f7', isPrivate: false },
        { name: 'hubraumCcm', type: 'Number', defaultValue: 689, isPrivate: false },
        { name: 'wheelieAktiv', type: 'Boolean', defaultValue: false, isPrivate: false },
      ],
      methods: [
        {
          name: 'starten',
          params: [],
          isAbstract: false,
          usesSuper: false,
          summary: 'Zuendet den Zweirad-Motor.',
          action: { kind: 'start', sound: 'Braaap! 🏍️' },
        },
        {
          name: 'wheelie',
          params: [],
          isAbstract: false,
          usesSuper: false,
          summary: 'Hebt das Vorderrad sichtbar an!',
          action: { kind: 'toggle', field: 'wheelieAktiv', onSound: 'Wheelie! 🏍️⬆️', offSound: 'Wieder auf beiden Raedern' },
        },
      ],
    },
    {
      name: 'Sportler',
      parent: 'Motorrad',
      isAbstract: false,
      svgType: 'sportler',
      description: 'Superbike – ueberschreibt starten() mit super() und dreht extra hoch.',
      attributes: [
        { name: 'marke', type: 'String', defaultValue: 'Ducati Panigale', isPrivate: false },
        { name: 'farbe', type: 'String', defaultValue: '#dc2626', isPrivate: false },
        { name: 'hubraumCcm', type: 'Number', defaultValue: 1103, isPrivate: false },
        { name: 'rennModus', type: 'Boolean', defaultValue: true, isPrivate: false },
      ],
      methods: [
        {
          name: 'starten',
          params: [],
          isAbstract: false,
          usesSuper: true,
          summary: 'Ruft super().starten() auf und schaltet in den Rennmodus.',
          action: { kind: 'start', sound: 'BRAAAP-IIIH! 🏍️🔥' },
        },
      ],
    },
    {
      name: 'Enduro',
      parent: 'Motorrad',
      isAbstract: false,
      svgType: 'enduro',
      description: 'Gelaende-Motorrad mit Stollenreifen.',
      attributes: [
        { name: 'marke', type: 'String', defaultValue: 'KTM 690 Enduro', isPrivate: false },
        { name: 'farbe', type: 'String', defaultValue: '#f97316', isPrivate: false },
        { name: 'gelaendeReifen', type: 'Boolean', defaultValue: true, isPrivate: false },
      ],
      methods: [
        {
          name: 'offroadFahren',
          params: [],
          isAbstract: false,
          usesSuper: false,
          summary: 'Faehrt ins Gelaende (+25 km/h).',
          action: { kind: 'accelerate', defaultDelta: 25, maxSpeed: 140, fuelCost: 6, sound: 'Staubwolke! 🏜️' },
        },
      ],
    },

    // --- BUS BRANCH ---
    {
      name: 'Bus',
      parent: 'Fahrzeug',
      isAbstract: false,
      svgType: 'bus',
      description: 'Personentransport mit Sitzplaetzen und Fahrgaesten.',
      attributes: [
        { name: 'marke', type: 'String', defaultValue: 'MAN Lion', isPrivate: false },
        { name: 'farbe', type: 'String', defaultValue: '#eab308', isPrivate: false },
        { name: 'sitzplaetze', type: 'Number', defaultValue: 40, isPrivate: false },
        { name: 'fahrgaeste', type: 'Number', defaultValue: 6, isPrivate: false },
      ],
      methods: [
        {
          name: 'starten',
          params: [],
          isAbstract: false,
          usesSuper: false,
          summary: 'Startet den grossen Bus-Dieselmotor und schliesst die Tueren.',
          action: { kind: 'start', sound: 'Pssshht (Tueren zu) – Bus rollt! 🚌' },
        },
        {
          name: 'einsteigen',
          params: ['anzahl'],
          isAbstract: false,
          usesSuper: false,
          summary: 'Laesst Fahrgaeste einsteigen (bis max. sitzplaetze).',
          action: { kind: 'board', defaultAmount: 5 },
        },
      ],
    },
    {
      name: 'Linienbus',
      parent: 'Bus',
      isAbstract: false,
      svgType: 'linienbus',
      description: 'Stadtbus mit Liniennummer und Haltestellen-Ansage.',
      attributes: [
        { name: 'marke', type: 'String', defaultValue: 'BVG Solaris', isPrivate: false },
        { name: 'farbe', type: 'String', defaultValue: '#facc15', isPrivate: false },
        { name: 'linie', type: 'String', defaultValue: 'Linie 42', isPrivate: false },
      ],
      methods: [
        {
          name: 'naechsterHalt',
          params: [],
          isAbstract: false,
          usesSuper: false,
          summary: 'Bremst sanft ab und sagt die naechste Haltestelle an.',
          action: { kind: 'brake', sound: 'Ding-Dong! Naechster Halt: Hauptbahnhof 🚏' },
        },
      ],
    },
    {
      name: 'Reisebus',
      parent: 'Bus',
      isAbstract: false,
      svgType: 'reisebus',
      description: 'Langstrecken-Bus mit Klimaanlage und Bordservice.',
      attributes: [
        { name: 'marke', type: 'String', defaultValue: 'Setra Comfort', isPrivate: false },
        { name: 'farbe', type: 'String', defaultValue: '#0ea5e9', isPrivate: false },
        { name: 'klimaAktiv', type: 'Boolean', defaultValue: true, isPrivate: false },
      ],
      methods: [
        {
          name: 'kaffeeServieren',
          params: [],
          isAbstract: false,
          usesSuper: false,
          summary: 'Serviert den Fahrgaesten frischen Kaffee.',
          action: { kind: 'sound', sound: 'Kaffee fuer alle Fahrgaeste! ☕' },
        },
      ],
    },

    // --- LKW BRANCH ---
    {
      name: 'LKW',
      parent: 'Fahrzeug',
      isAbstract: false,
      svgType: 'lkw',
      description: 'Lastkraftwagen fuer schwere Fracht mit Ladekapazitaet.',
      attributes: [
        { name: 'marke', type: 'String', defaultValue: 'Volvo FH16', isPrivate: false },
        { name: 'farbe', type: 'String', defaultValue: '#10b981', isPrivate: false },
        { name: 'maxLadungTonnen', type: 'Number', defaultValue: 24, isPrivate: false },
        { name: 'ladungTonnen', type: 'Number', defaultValue: 6, isPrivate: false },
      ],
      methods: [
        {
          name: 'starten',
          params: [],
          isAbstract: false,
          usesSuper: false,
          summary: 'Startet den schweren LKW-Diesel.',
          action: { kind: 'start', sound: 'Grollen! Schwerer Diesel laeuft 🚛' },
        },
        {
          name: 'hupen',
          params: [],
          isAbstract: false,
          usesSuper: false,
          summary: 'Ueberschreibt hupen() mit einem tiefen Drucklufthorn.',
          action: { kind: 'sound', sound: 'HOOOONK!! 📯🚛' },
        },
        {
          name: 'beladen',
          params: ['tonnen'],
          isAbstract: false,
          usesSuper: false,
          summary: 'Laedt Fracht auf die Ladeflaeche (prueft maxLadungTonnen!).',
          action: { kind: 'load', defaultAmount: 6 },
        },
      ],
    },
    {
      name: 'Sattelzug',
      parent: 'LKW',
      isAbstract: false,
      svgType: 'sattelzug',
      description: 'Fernverkehrs-LKW mit koppelbarem Auflieger.',
      attributes: [
        { name: 'marke', type: 'String', defaultValue: 'Scania R500', isPrivate: false },
        { name: 'farbe', type: 'String', defaultValue: '#0284c7', isPrivate: false },
        { name: 'anhaengerGekoppelt', type: 'Boolean', defaultValue: true, isPrivate: false },
      ],
      methods: [
        {
          name: 'ankoppeln',
          params: [],
          isAbstract: false,
          usesSuper: false,
          summary: 'Koppelt den Sattelauflieger an oder ab.',
          action: { kind: 'toggle', field: 'anhaengerGekoppelt', onSound: 'Auflieger angekoppelt! 🔗', offSound: 'Auflieger abgekoppelt' },
        },
      ],
    },
    {
      name: 'Kipper',
      parent: 'LKW',
      isAbstract: false,
      svgType: 'kipper',
      description: 'Baustellen-LKW mit hydraulisch kippbarer Mulde.',
      attributes: [
        { name: 'marke', type: 'String', defaultValue: 'Mercedes Arocs', isPrivate: false },
        { name: 'farbe', type: 'String', defaultValue: '#ea580c', isPrivate: false },
        { name: 'muldeGekippt', type: 'Boolean', defaultValue: false, isPrivate: false },
      ],
      methods: [
        {
          name: 'abkippen',
          params: [],
          isAbstract: false,
          usesSuper: false,
          summary: 'Kippt die Mulde hydraulisch hoch und entleert die Ladung!',
          action: { kind: 'dump', sound: 'Kipp! Ladung abgeladen! 🏗️' },
        },
      ],
    },
  ];
}
