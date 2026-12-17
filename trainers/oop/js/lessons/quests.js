/**
 * 8 progressive OOP Quests from Abstract Base Class to Polymorphism & Custom Subclass.
 */

export const OOP_QUESTS = [
  {
    id: 'oq1-abstract',
    title: '1. Abstrakter Bauplan (Fahrzeug)',
    concept: 'Abstrakte Klasse',
    goal: 'Versuche einmal, die abstrakte Basisklasse `Fahrzeug` direkt zu bauen – und lies, warum man nur konkrete Kindklassen bauen darf.',
    hint: 'Klicke links auf `Fahrzeug` → „Instanz bauen“ oder tippe `Fahrzeug()` in die Konsole.',
    check: (world) => world.eventLog.some((e) => e.startsWith('blocked_abstract:Fahrzeug')),
  },
  {
    id: 'oq2-two-instances',
    title: '2. Zwei Cabrios, ein Bauplan',
    concept: 'Klasse vs. Objekt',
    goal: 'Baue ZWEI `Cabrio`-Objekte in die Garage und oeffne das Verdeck nur bei einem davon (`verdeckUmschalten()`).',
    hint: 'Baue zweimal `Cabrio` und klicke nur bei einem auf `verdeckUmschalten()`. Beobachte, dass das andere geschlossen bleibt!',
    check: (world) => {
      const cabrios = Array.from(world.instances.values()).filter((i) => i.className === 'Cabrio');
      return cabrios.length >= 2 && cabrios.some((c) => c.state.verdeckOffen) && cabrios.some((c) => !c.state.verdeckOffen);
    },
  },
  {
    id: 'oq3-attributes',
    title: '3. Attribute individuell aendern',
    concept: 'Objekt-Zustand',
    goal: 'Aendere bei einem gebauten Objekt die Farbe ueber die Konsole (z. B. `cabrio_1.farbe = "rot"`).',
    hint: 'Tippe z. B. `cabrio_1.farbe = "rot"` (oder nutze den Namen deines Objekts aus der Garage).',
    check: (world) => world.eventLog.some((e) => e.startsWith('set:') && e.endsWith('.farbe')),
  },
  {
    id: 'oq4-inheritance',
    title: '4. Geerbte Methode verfolgen',
    concept: 'Vererbung (Lookup)',
    goal: 'Baue ein `Rennauto` und rufe eine von `Fahrzeug` geerbte Methode wie `bremsen()` (oder `hupen()` von `Auto`) auf – schau dir den Lookup-Pfeil an!',
    hint: 'Baue `Rennauto` und klicke auf `bremsen()` oder `hupen()`.',
    check: (world) =>
      world.eventLog.some(
        (e) => e.startsWith('call:Rennauto:') && (e.endsWith('.bremsen') || e.endsWith('.hupen'))
      ),
  },
  {
    id: 'oq5-override-super',
    title: '5. Override & super() live sehen',
    concept: 'Ueberschreiben + super()',
    goal: 'Rufe `starten()` auf einem `Rennauto` (oder `Sportler`) auf und verfolge im Trace, wie erst `super().starten()` in der Elternklasse laeuft!',
    hint: 'Klicke bei deinem `Rennauto` auf `starten()` – im Trace siehst du den Sprung zu `Auto.starten()`.',
    check: (world) =>
      world.eventLog.some(
        (e) => (e.startsWith('call:Rennauto:') || e.startsWith('call:Sportler:')) && e.endsWith('.starten')
      ),
  },
  {
    id: 'oq6-encapsulation',
    title: '6. Geheimfach im Tank (Kapselung)',
    concept: 'Private Felder & Setter',
    goal: 'Versuche in der Konsole `obj._tankstand = 999` direkt zu setzen (Schloss blockiert!) und tanke danach korrekt ueber `tanken(30)`.',
    hint: 'Tippe z. B. `rennauto_1._tankstand = 999` und danach `rennauto_1.tanken(30)`.',
    check: (world) =>
      world.eventLog.some((e) => e.startsWith('blocked_private:')) &&
      world.eventLog.some((e) => e.endsWith('.tanken')),
  },
  {
    id: 'oq7-polymorphism',
    title: '7. Polymorphie auf der Teststrecke',
    concept: 'Polymorphie',
    goal: 'Stelle mindestens 3 verschiedene Fahrzeugtypen (z. B. `Rennauto`, `Linienbus`, `Kipper`) in die Garage und klicke auf „Alle starten!“ (oder tippe `alle.starten()`).',
    hint: 'Baue verschiedene Klassen (z. B. `Linienbus` + `Kipper` + `Rennauto`) und klicke oben in der Garage auf „▶ Alle starten!“.',
    check: (world) =>
      world.eventLog.some((e) => {
        const m = e.match(/^poly:starten:types=(\d+):/);
        return Boolean(m && Number(m[1]) >= 3);
      }),
  },
  {
    id: 'oq8-custom-class',
    title: '8. Deine eigene Unterklasse bauen!',
    concept: 'Eigene Vererbung',
    goal: 'Erstelle eine eigene Unterklasse (z. B. `ElektroAuto` erbt von `Auto`) ueber den Klassen-Baukasten oder `class ElektroAuto extends Auto` und baue daraus ein Objekt!',
    hint: 'Klicke links oben auf „+ Eigene Klasse“, waehle Elternklasse `Auto`, Name `ElektroAuto`, und klicke danach auf „Instanz bauen“.',
    check: (world) => {
      const customNames = new Set(
        Array.from(world.classes.values())
          .filter((c) => c.isCustom)
          .map((c) => c.name)
      );
      return Array.from(world.instances.values()).some((i) => customNames.has(i.className));
    },
  },
];
