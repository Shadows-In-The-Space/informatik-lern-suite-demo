/**
 * Beginner-friendly German OOP Glossary & 9-Step Interactive Guided Tour.
 */

export const OOP_GLOSSARY = [
  {
    id: 'klasse',
    term: 'Klasse (Class)',
    badge: '📐 Bauplan',
    simple: 'Ein Bauplan, der beschreibt, welche Eigenschaften (Attribute) und Fähigkeiten (Methoden) ein Ding hat.',
    analogy: 'Wie die technische Zeichnung eines Autos – damit kannst du noch nicht fahren, aber beliebig viele Autos daraus bauen.',
    inApp: 'Links im Stammbaum stehen alle Klassen (Auto, Cabrio, Rennauto, Bus, LKW …).',
  },
  {
    id: 'objekt',
    term: 'Objekt / Instanz',
    badge: '🚗 Gebautes Fahrzeug',
    simple: 'Ein konkretes, eigenständiges Exemplar, das aus einer Klasse gebaut wurde.',
    analogy: 'Zwei rote und blaue Cabrios auf der Straße: gleicher Bauplan, aber eigene Farbe, eigener Tank und eigener Kilometerstand.',
    inApp: 'Rechts in der Garage stehen deine gebauten Objekte (z. B. cabrio_1, cabrio_2).',
  },
  {
    id: 'attribut',
    term: 'Attribut (Eigenschaft)',
    badge: '🏷️ Daten',
    simple: 'Ein Wert, den sich jedes Objekt merkt (z. B. Farbe, Marke, Geschwindigkeit, Verdeck offen/zu).',
    analogy: 'Wie Einträge im Fahrzeugschein oder Anzeigen auf dem Armaturenbrett.',
    inApp: 'Die kleinen Status-Karten unter jedem Fahrzeug (marke, geschwindigkeit, verdeckOffen …).',
  },
  {
    id: 'methode',
    term: 'Methode (Fähigkeit)',
    badge: '⚙️ Aktion',
    simple: 'Eine Funktion, die zu einer Klasse gehört und etwas mit dem Objekt tut oder seinen Zustand ändert.',
    analogy: 'Knöpfe und Pedale im Auto: starten(), beschleunigen(), bremsen(), hupen().',
    inApp: 'Die anklickbaren Buttons unter jedem Fahrzeug – oder Aufrufe wie cabrio_1.starten() in der Konsole.',
  },
  {
    id: 'abstrakt',
    term: 'Abstrakte Klasse',
    badge: '🧩 Grund-Bauplan',
    simple: 'Eine unvollständige Elternklasse, die nur Gemeinsamkeiten sammelt und NICHT direkt gebaut werden darf.',
    analogy: 'Du kannst im Autohaus kein „Fahrzeug“ ohne Typ kaufen – es muss konkret ein Auto, Motorrad, Bus oder LKW sein.',
    inApp: 'Ganz oben im Stammbaum: Fahrzeug (abstract) – versuchst du es zu bauen, erklärt dir die App warum das blockiert wird.',
  },
  {
    id: 'vererbung',
    term: 'Vererbung (extends)',
    badge: '⬜ Geerbt',
    simple: 'Eine Unterklasse übernimmt automatisch alle Attribute und Methoden ihrer Elternklasse und erweitert sie.',
    analogy: 'Ein Cabrio IST ein Auto (und damit auch ein Fahrzeug): Es muss bremsen() und tanken() nicht neu erfinden.',
    inApp: 'Graue Einträge mit „von Fahrzeug“ oder „von Auto“ im Bauplan zeigen genau, was geerbt wurde.',
  },
  {
    id: 'override',
    term: 'Überschreiben (Override)',
    badge: '🟧 Override ⚡',
    simple: 'Eine Unterklasse ersetzt eine geerbte Methode durch eine eigene, speziellere Version mit demselben Namen.',
    analogy: 'Jedes Fahrzeug kann hupen() – aber ein LKW macht „HOOOONK!!“, ein Auto „Moep Moep!“.',
    inApp: 'Orange markierte Methoden mit Blitz ⚡ (z. B. Rennauto.starten(), Rennauto.beschleunigen(), LKW.hupen()).',
  },
  {
    id: 'super',
    term: 'super()',
    badge: '⬆️ Eltern aufrufen',
    simple: 'Ruft innerhalb einer überschriebenen Methode bewusst zuerst die Original-Version der Elternklasse auf.',
    analogy: 'Das Rennauto startet erst ganz normal wie ein Auto (super().starten()) und zündet danach zusätzlich seinen Sportauspuff.',
    inApp: 'In der Method-Lookup-Spur siehst du den blauen super()-Sprung hoch zur Elternklasse!',
  },
  {
    id: 'kapselung',
    term: 'Kapselung (Privat 🔒)',
    badge: '🔒 Geschützt',
    simple: 'Wichtige interne Daten werden vor direktem Ändern geschützt und dürfen nur über geprüfte Methoden verändert werden.',
    analogy: 'Der Tank ist hinter einem Tankdeckel geschützt – du kannst nicht einfach „999 % Sprit“ hineinschreiben, sondern musst regulär tanken().',
    inApp: 'Rot markiertes Feld _tankstand 🔒 – teste cabrio_1._tankstand = 999 in der Konsole vs. cabrio_1.tanken(30)!',
  },
  {
    id: 'polymorphie',
    term: 'Polymorphie',
    badge: '🎭 Viele Formen',
    simple: 'Derselbe Methodenaufruf (z. B. starten()) funktioniert bei ganz verschiedenen Objekten – und jedes verhält sich passend zu seinem Typ.',
    analogy: 'Der Start-Befehl „Alle los!“ an Rennauto, Linienbus und Kipper: Alle verstehen starten(), aber jeder startet völlig anders.',
    inApp: 'Der grüne Button „▶ Alle starten!“ oben in der Garage (oder alle.starten() in der Konsole).',
  },
];

export const TOUR_STEPS = [
  {
    id: 't1-welcome',
    title: 'Willkommen bei OOP – worum geht es hier?',
    badge: 'Überblick',
    targetSelector: '.topbar',
    explanation:
      'In der Objektorientierten Programmierung (OOP) beschreibt man Programme wie Dinge aus der echten Welt: mit Bauplänen (Klassen) und fertigen Exemplaren (Objekten). Statt alles doppelt zu schreiben, erben Unterklassen die Fähigkeiten ihrer Eltern.',
    whyItMatters:
      'Du kannst diese Tour jederzeit oben rechts über „🎓 Tour“ ein- oder ausschalten – und über „📖 Begriffe“ jedes Fachwort nachschlagen.',
    demoLabel: null,
    demoKey: null,
  },
  {
    id: 't2-classes',
    title: 'Schritt 1: Was ist eine Klasse (Bauplan)?',
    badge: '📐 Klasse',
    targetSelector: '.pane-left',
    explanation:
      'Links siehst du den Stammbaum aller Baupläne (Klassen): Ganz oben steht „Fahrzeug“, darunter „Auto“, „Motorrad“, „Bus“ und „LKW“ – und darunter noch speziellere Typen wie „Rennauto“ oder „Cabrio“. Ein Bauplan beschreibt nur, WAS ein Objekt hat und kann.',
    whyItMatters:
      'Klicke links auf eine beliebige Klasse (z. B. Auto oder Cabrio), um ihren Bauplan unten zu öffnen.',
    demoLabel: '▶ Auto-Bauplan zeigen',
    demoKey: 'select_auto',
  },
  {
    id: 't3-abstract',
    title: 'Schritt 2: Warum ist „Fahrzeug“ abstrakt?',
    badge: '🧩 Abstrakte Klasse',
    targetSelector: '#blueprint-detail',
    explanation:
      '„Fahrzeug“ trägt das Schild „abstract“: Es ist ein unvollständiger Grund-Bauplan. Jedes Fahrzeug hat zwar Marke, Farbe und eine Bremse – aber ein allgemeines „Fahrzeug“ weiß nicht, wie es startet. Deshalb darf man nur konkrete Unterklassen (Auto, Bus, LKW …) bauen.',
    whyItMatters:
      'Abstrakte Klassen verhindern unfertige Objekte und zwingen jede Kindklasse dazu, wichtige Methoden (wie starten()) sauber umzusetzen.',
    demoLabel: '▶ Live testen: Fahrzeug() versuchen',
    demoKey: 'try_abstract',
  },
  {
    id: 't4-instances',
    title: 'Schritt 3: Klasse vs. Objekt (Instanz)',
    badge: '🚗 Objekte',
    targetSelector: '#garage-grid',
    explanation:
      'Aus EINEM Bauplan („Cabrio“) kannst du beliebig viele echte Objekte bauen (z. B. cabrio_1 und cabrio_2). Jedes Objekt lebt für sich allein in der Garage: Öffnest du bei cabrio_1 das Verdeck und färbst es rot, bleibt cabrio_2 geschlossen und gelb!',
    whyItMatters:
      'Das ist der wichtigste Unterschied in OOP: Die Klasse ist die Vorlage, die Objekte sind die echten „Dinge“ im Speicher.',
    demoLabel: '▶ Live vorführen: 2 Cabrios bauen & 1 öffnen',
    demoKey: 'demo_two_cabrios',
  },
  {
    id: 't5-inheritance',
    title: 'Schritt 4: Vererbung – nichts doppelt schreiben!',
    badge: '⬜ Vererbung',
    targetSelector: '#blueprint-detail',
    explanation:
      'Schau auf die Farben im Bauplan: GRAU bedeutet „geerbt“ (z. B. bremsen() von Fahrzeug), GRÜN bedeutet „neu in dieser Klasse“ (z. B. turboAktiv bei Rennauto). Weil Rennauto von Auto erbt und Auto von Fahrzeug, bekommt Rennauto alles automatisch geschenkt!',
    whyItMatters:
      'Änderst du eine Regel einmal in Fahrzeug, profitieren sofort alle 13 Unterklassen automatisch davon.',
    demoLabel: '▶ Live vorführen: Rennauto erbt bremsen()',
    demoKey: 'demo_inheritance',
  },
  {
    id: 't6-override-super',
    title: 'Schritt 5: Überschreiben (Override ⚡) & super()',
    badge: '🟧 Override + super()',
    targetSelector: '.trace-panel',
    explanation:
      'Manchmal reicht die geerbte Methode nicht: Ein Rennauto startet lauter als ein normales Auto. Deshalb überschreibt es starten() (ORANGE ⚡). Mit super().starten() ruft es aber zuerst kurz die Elternmethode in Auto auf – genau das siehst du Schritt für Schritt in der Lookup-Spur!',
    whyItMatters:
      'Du siehst hier live, wie jede OOP-Sprache (Python, JS, Java) eine Methode von der Unterklasse nach oben durch den Stammbaum sucht.',
    demoLabel: '▶ Live vorführen: Rennauto.starten() + super()',
    demoKey: 'demo_override_super',
  },
  {
    id: 't7-encapsulation',
    title: 'Schritt 6: Kapselung (Private Felder 🔒)',
    badge: '🔒 Kapselung',
    targetSelector: '#console-form',
    explanation:
      'Der Tankstand „_tankstand“ ist mit einem Schloss 🔒 geschützt (privat). Niemand soll von außen Unsinn wie -50 % oder 999 % direkt hineinschreiben können. Stattdessen geht die Änderung nur über die sichere Methode tanken(liter), die den Wert auf 0–100 % begrenzt.',
    whyItMatters:
      'Kapselung verhindert schwer auffindbare Bugs in großen Programmen, weil kaputte Zustände gar nicht erst entstehen können.',
    demoLabel: '▶ Live vorführen: Direktzugriff blockieren & tanken',
    demoKey: 'demo_encapsulation',
  },
  {
    id: 't8-polymorphism',
    title: 'Schritt 7: Polymorphie („Viele Formen“)',
    badge: '🎭 Polymorphie',
    targetSelector: '.garage-actions',
    explanation:
      'Jetzt kommt die Magie von OOP: In deiner Garage stehen ganz verschiedene Fahrzeuge (Cabrio, Rennauto, Linienbus, Kipper). Trotzdem brauchst du nur EINEN gemeinsamen Befehl „▶ Alle starten!“ – und jedes Objekt führt automatisch seine eigene starten()-Methode aus!',
    whyItMatters:
      'Du musst im Code kein riesiges if/else („wenn Bus dann …, wenn LKW dann …“) schreiben – jedes Objekt weiß selbst, wie es reagiert.',
    demoLabel: '▶ Live vorführen: Alle Fahrzeuge starten!',
    demoKey: 'demo_polymorphism',
  },
  {
    id: 't9-code-and-own',
    title: 'Schritt 8: Echter Code & eigene Klasse bauen!',
    badge: '💻 Praxis',
    targetSelector: '#code-mirror',
    explanation:
      'Unten links siehst du jederzeit den echten OOP-Code der gewählten Klasse – umschaltbar zwischen Python, JavaScript, Java und C# (inkl. virtual/override und base.starten()!). Über „+ Eigene Klasse“ oben rechts kannst du deine eigene Unterklasse (z. B. ElektroAuto) entwerfen oder die 8 Quests lösen!',
    whyItMatters:
      'Du hast alle Grundbausteine von OOP gesehen! Viel Spaß beim freien Ausprobieren – die Tour kannst du oben jederzeit wieder einschalten.',
    demoLabel: null,
    demoKey: null,
  },
];
