/**
 * Beginner-friendly (ELI10 + IHK FIAE) Guided Tour, Glossary, 12 Quests & 4 Bug-Hunt Challenges
 * for the Programmier- & Algorithmen-Trainer.
 */

export const PROGRAMMING_TOUR_STEPS = [
  {
    id: 'pr1-welcome',
    badge: 'Überblick',
    title: 'Willkommen in der Programmier-Werkstatt!',
    targetSelector: '#mode-tabs',
    explanation:
      'Stell dir ein Computerprogramm wie eine genaue Koch- oder Bauanleitung vor, die Schritt für Schritt abgearbeitet wird. Hier siehst du in Zeitlupe, was sonst unsichtbar im Arbeitsspeicher passiert – ganz ohne Vorwissen und ohne Angst, etwas kaputtzumachen. Mit ◀ und ▶ gehst du jeden einzelnen Befehl in deinem eigenen Tempo durch.',
    whyItMatters:
      'Du kannst diese Tour oben rechts jederzeit über „🎓 Tour“ ein- oder ausschalten – und oben zwischen 5 interaktiven Werkbänken wechseln.',
    demoLabel: null,
    demoKey: null,
  },
  {
    id: 'pr2-codeview',
    badge: 'Bauplan & Code',
    title: 'Schritt 1: 7 Ansichten für denselben Ablauf (PAP, Struktogramm & Code)',
    targetSelector: '#code-panel',
    explanation:
      'Egal ob Python, JavaScript, Java, C# oder ein grafischer Ablaufplan – die Logik dahinter ist immer identisch. Links kannst du jederzeit zwischen Struktogramm (gestapelte Bauklötze), PAP (Pfeil-Plan), IHK-Pseudocode und echten Programmiersprachen umschalten. Die gerade ausgeführte Zeile leuchtet dabei immer gelb auf!',
    whyItMatters:
      'In der IHK-Prüfung (AP1 & AP2) musst du PAP, Struktogramme und Pseudocode sicher lesen – hier vergleichst du alle direkt nebeneinander.',
    demoKey: 'demo_shipping_pap',
    demoLabel: '▶ Live vorführen: Versandkosten im PAP zeigen',
  },
  {
    id: 'pr3-trace',
    badge: 'Detektiv-Block',
    title: 'Schritt 2: Schreibtischtest (Tracetabelle) & Vorhersage-Modus',
    targetSelector: '#trace-panel',
    explanation:
      'Unten links liegt dein Detektiv-Notizblock (Tracetabelle): Dort siehst du nach jedem einzelnen Schritt, welcher Wert gerade in welcher Variablen-Schublade liegt. Schaltest du „🧠 Selbst raten“ ein, hält das Programm kurz an und lässt dich den nächsten Wert selbst vorhersagen – mit sofortigem Feedback!',
    whyItMatters:
      'Der Schreibtischtest ist eine der wichtigsten Aufgaben in der IHK-Prüfung, weil er zeigt, ob man Code wirklich im Kopf nachvollziehen kann.',
    demoLabel: null,
    demoKey: null,
  },
  {
    id: 'pr4-arrays',
    badge: 'Arrays & Strukturen',
    title: 'Schritt 3: Schließfächer ab 0, 2D-Kinosaal, Stack, Queue & Baum',
    targetSelector: '#stage-panel',
    explanation:
      'Stell dir ein Array wie eine Reihe nummerierter Schließfächer vor – mit einer wichtigen Computer-Besonderheit: Das allererste Fach hat IMMER die Nummer 0! Außerdem probierst du hier einen 2D-Kinosaal (Reihe & Platz), die Binäre Suche (Halbier-Trick im Telefonbuch), Stack (Pfannkuchen-Stapel), Queue (Warteschlange) und Binärbaum aus.',
    whyItMatters:
      'Listen, Indizes und Datenstrukturen bilden das Fundament fast jeder echten Geschäfts-Software.',
    demoKey: 'demo_arrays',
    demoLabel: '▶ Live vorführen: Schließfächer & 2D-Saal öffnen',
  },
  {
    id: 'pr5-bubblesort',
    badge: 'Bubblesort',
    title: 'Schritt 4: Cola & Fanta umfüllen (Dreieckstausch mit temp)',
    targetSelector: '#stage-panel',
    explanation:
      'Beim Bubblesort vergleichen sich immer zwei Nachbarn – die größere Zahl wandert wie eine Luftblase nach rechts. Willst du zwei Werte tauschen, brauchst du wie bei einem Glas Cola und einem Glas Fanta ein drittes leeres Hilfsglas („temp“), damit nichts überschrieben wird! Das Flag „getauscht“ spart Arbeit, sobald die Liste bereits sortiert ist.',
    whyItMatters:
      'Bubblesort, Dreieckstausch und der Unterschied zwischen O(n) und O(n²) sind absolute Klassiker in jeder Informatik-Prüfung.',
    demoKey: 'demo_bubblesort',
    demoLabel: '▶ Live vorführen: Bubblesort + temp starten',
  },
  {
    id: 'pr6-astar',
    badge: 'A-Stern (A*)',
    title: 'Schritt 5: Der schlaue Schatzsucher mit Kompass (f = g + h)',
    targetSelector: '#stage-panel',
    explanation:
      'Wie findet ein Navigationsgerät den schnellsten Weg um Hindernisse und Staus herum? Auf unserer 2D-Schatzkarte zählt der A*-Algorithmus nicht nur die bereits gelaufenen Schritte (g), sondern schätzt per Luftlinie zusätzlich den Restweg (h). Die kleinste Gesamtsumme f = g + h auf der Merkliste gewinnt – im direkten Vergleich mit Dijkstra, BFS und DFS!',
    whyItMatters:
      'Du siehst live an der Anzahl besuchter Felder, warum eine gute Schätzfunktion (Heuristik) Suchwege drastisch verkürzt.',
    demoKey: 'demo_astar',
    demoLabel: '▶ Live vorführen: A-Stern auf Sumpf-Karte zeigen',
  },
  {
    id: 'pr7-workshop',
    badge: 'IHK-Werkstatt',
    title: 'Schritt 6: Selbst programmieren, Bugs jagen & 12 Quests lösen!',
    targetSelector: '#stage-panel',
    explanation:
      'Im 5. Tab schreibst du eigenen Code oder reparierst typische Praxis- und Prüfungsfehler (z. B. Off-by-One-Fehler, fehlendes temp oder den Grenzfall 50 €). Unsere eingebaute Test-Ampel prüft automatisch alle Grenzfälle – 100 % sicher im Browser ohne Absturzgefahr bei Endlosschleifen. Oben über „📚 Theorie & Medien“ warten zusätzlich Mindmap & Spickzettel!',
    whyItMatters:
      'Alle 12 gelösten Quests werden automatisch im Hub der Informatik Lern-Suite gespeichert.',
    demoKey: 'demo_workshop',
    demoLabel: '▶ Live vorführen: Bug-Jagd öffnen',
  },
];

export const PROGRAMMING_GLOSSARY = [
  {
    id: 'variable',
    term: 'Variable & Datentyp',
    badge: 'Schublade',
    simple: 'Eine beschriftete Schublade, in der dein Computer einen Wert aufbewahrt. Der Datentyp bestimmt die Sorte: ganze Zahl (int), Kommazahl (float), Text (string) oder An/Aus (bool).',
    analogy: 'Schublade „punkte“ = 10 Murmeln (int), Lichtschalter „istFertig“ = true (bool).',
    inApp: 'Im Tab „Grundlagen“ siehst du den Inhalt jeder Schublade live in den Funktions-Kartons.',
  },
  {
    id: 'modulo',
    term: 'Modulo (%)',
    badge: 'Rest beim Teilen',
    simple: 'Gibt den Rest zurück, der beim Teilen ganzer Zahlen übrig bleibt.',
    analogy: '7 Gummibärchen gerecht an 2 Kinder → jedes bekommt 3, und 1 bleibt übrig (7 % 2 = 1 → ungerade!).',
    inApp: 'Wird im Versandkosten-Beispiel direkt mitberechnet.',
  },
  {
    id: 'pap_ns',
    term: 'PAP & Struktogramm',
    badge: 'IHK-Bauplan',
    simple: 'Zwei grafische Baupläne für Programme: PAP (DIN 66001) nutzt Ovale, Rechtecke, Frage-Rauten und Pfeile; das Nassi-Shneiderman-Struktogramm (DIN 66261) stapelt Bauklötze ohne Pfeile.',
    analogy: 'Brettspiel-Pfad mit Pfeilen (PAP) vs. ineinander gestapelte Lego-Steine (Struktogramm).',
    inApp: 'Links im Code-Spiegel auf „🧱 Struktogramm“ oder „🔀 PAP“ klicken!',
  },
  {
    id: 'function',
    term: 'Funktion, Parameter & return',
    badge: 'Saftpresse',
    simple: 'Ein wiederverwendbarer Mini-Roboter: Du gibst ihm Zutaten (Parameter), er rechnet darin mit eigenen lokalen Variablen und gibt ein Ergebnis (return) zurück.',
    analogy: 'Saftpresse: Äpfel rein (Parameter) → drinnen pressen → fertiger Apfelsaft raus (return).',
    inApp: 'Im Call-Stack erscheint für jeden Funktionsaufruf ein eigener blauer Karton.',
  },
  {
    id: 'val_ref',
    term: 'Call-by-Value vs. Call-by-Reference',
    badge: 'Kopie vs. Schlüssel',
    simple: 'Bei Call-by-Value (einfache Zahlen) bekommt die Funktion nur eine Kopie. Bei Call-by-Reference (Arrays/Listen) zeigt sie auf dasselbe Objekt im Speicher (Heap)!',
    analogy: 'Fotokopie meiner Liste bemalen (Original bleibt heil) vs. Zimmerschlüssel zum selben Zimmer.',
    inApp: 'Tab 1 → Szenario „Saftpresse & Zimmerschlüssel“.',
  },
  {
    id: 'trace',
    term: 'Schreibtischtest (Tracetabelle)',
    badge: 'Detektiv-Block',
    simple: 'Du spielst selbst Computer und notierst Zeile für Zeile alle Variablenwerte in einer Tabelle, um Fehler ohne PC zu finden.',
    analogy: 'Ein Detektiv-Notizblock, der jede Veränderung protokolliert.',
    inApp: 'Unten links – inklusive „🧠 Selbst raten“-Modus zum Üben!',
  },
  {
    id: 'recursion',
    term: 'Rekursion & Abbruchbedingung',
    badge: 'Matroschka',
    simple: 'Eine Funktion ruft sich selbst mit einem kleineren Problem auf – bis die Abbruchbedingung (Basisfall) Stopp sagt.',
    analogy: 'Matroschka-Puppen öffnen, bis die kleinste Puppe erreicht ist – sonst endlos!',
    inApp: 'Tab 1 → „Matroschka-Rekursion (4!)“.',
  },
  {
    id: 'array',
    term: 'Array / Liste & 0-Index',
    badge: 'Schließfächer',
    simple: 'Eine nummerierte Reihe von Speicherplätzen. Die Nummerierung startet bei 0! Bei Länge 5 gibt es nur die Indizes 0, 1, 2, 3, 4.',
    analogy: 'Schul-Schließfächer ab Nr. 0 – Fach Nr. 5 gibt es nicht (Index-Out-of-Bounds!).',
    inApp: 'Tab 2: Alle Methoden (push, pop, insert, remove, slice, indexOf, filter, map) live testen.',
  },
  {
    id: 'matrix',
    term: '2D-Array (Matrix)',
    badge: 'Kinosaal',
    simple: 'Eine Tabelle aus Zeilen und Spalten: Erst die Reihe [r], dann der Platz [s]. Wird fast immer mit zwei verschachtelten Schleifen durchlaufen.',
    analogy: 'Kinosaal oder Schachbrett: Reihe 1, Platz 2 → saal[1][2].',
    inApp: 'Tab 2 → „2D-Kinosaal“ & Tab 4 → „Schatzkarte“.',
  },
  {
    id: 'bsearch',
    term: 'Lineare vs. Binäre Suche',
    badge: 'Halbier-Trick',
    simple: 'Lineare Suche prüft jedes Fach nacheinander O(n). Binäre Suche braucht eine sortierte Liste und halbiert jedes Mal den Suchbereich O(log n).',
    analogy: 'Wörterbuch Seite für Seite blättern vs. immer in der Mitte aufschlagen.',
    inApp: 'Tab 2 → „Binäre Suche“ Schritt für Schritt durchlaufen.',
  },
  {
    id: 'stack_queue',
    term: 'Stack (LIFO) & Queue (FIFO)',
    badge: 'Stapel & Schlange',
    simple: 'Stack = Last-In-First-Out (zuletzt drauf, zuerst runter). Queue = First-In-First-Out (zuerst rein, zuerst raus).',
    analogy: 'Pfannkuchen-Stapel (Stack → Motor von DFS) vs. Eisdielen-Schlange (Queue → Motor von BFS).',
    inApp: 'Tab 2 → Bereich „IHK-Datenstrukturen“.',
  },
  {
    id: 'hashmap',
    term: 'HashMap / Dictionary',
    badge: 'Garderobenmarke',
    simple: 'Speichert Paare aus eindeutigem Schlüssel (Key) und Wert (Value) für blitzschnellen Zugriff in O(1).',
    analogy: 'Du gibst Garderobenmarke „42“ ab und bekommst sofort deine Jacke.',
    inApp: 'Tab 2 → Bereich „IHK-Datenstrukturen“.',
  },
  {
    id: 'bst',
    term: 'Binärer Suchbaum (BST)',
    badge: 'Zahlen-Wegweiser',
    simple: 'Jeder Knoten hat maximal zwei Kinder: Links stehen immer kleinere Werte, rechts immer größere. Liest man Links-Mitte-Rechts (In-Order), ist alles sortiert!',
    analogy: 'Ein Wegweiser im Wald: kleiner nach links, größer nach rechts.',
    inApp: 'Tab 2 → Binärbaum mit Einfügen, Suchen & In-Order-Ausgabe.',
  },
  {
    id: 'bubblesort',
    term: 'Bubblesort & Dreieckstausch (temp)',
    badge: 'Sprudelglas',
    simple: 'Vergleicht Nachbarn und tauscht sie über eine Hilfsvariable „temp“, bis die größte Zahl ganz rechts steht. Mit „getauscht“-Flag bricht er ab, sobald nichts mehr getauscht wurde.',
    analogy: 'Cola & Fanta in zwei Gläsern tauschen → du brauchst ein 3. leeres Glas („temp“)!',
    inApp: 'Tab 3 → Sortierlabor mit sichtbarem temp-Glas.',
  },
  {
    id: 'bigo',
    term: 'Big-O-Laufzeit (Komplexität)',
    badge: 'Aufwand',
    simple: 'Beschreibt, wie stark die Rechenarbeit wächst, wenn die Datenmenge n größer wird: O(1) sofort · O(log n) halbieren · O(n) 1× alle · O(n²) jeder gegen jeden.',
    analogy: '10 Kinder schütteln sich die Hände: ~100 Handshakes (O(n²)), bei 100 Kindern schon ~10.000!',
    inApp: 'Live-Vergleich in Tab 2 (Binäre Suche) & Tab 3 (Bubblesort sortiert vs. umgekehrt).',
  },
  {
    id: 'astar',
    term: 'A-Stern (A*): g, h, f = g + h',
    badge: 'Kompass-Suche',
    simple: 'Findet den kürzesten Weg sehr schnell: g = bisherige Kosten vom Start, h = geschätzte Luftlinie (Heuristik) zum Ziel, f = g + h. Open List = noch prüfen, Closed List = fertig.',
    analogy: 'Schatzsucher mit Schrittzähler (g), Kompass (h) und Merkzettel (Open List).',
    inApp: 'Tab 4 → Pathfinding-Labor im Direktvergleich mit Dijkstra, BFS & DFS.',
  },
  {
    id: 'boundary',
    term: 'Grenzwertanalyse & Fehlerarten',
    badge: 'IHK-Testen',
    simple: 'Testet gezielt an den Rändern (z. B. 49, 50, 51 bei „ab 50“). Unterscheidet Syntaxfehler (Tippfehler), Laufzeitfehler (Crash, z. B. Index falsch) und Logikfehler (falsches Ergebnis).',
    analogy: 'Türen-Test genau auf der Schwelle – dort passieren die meisten Off-by-One-Bugs!',
    inApp: 'Tab 5 → IHK-Werkstatt mit automatischer Test-Ampel.',
  },
];

export const BUG_CHALLENGES = [
  {
    id: 'bug_shipping',
    title: '1. Grenzfall-Bug: Versandkosten ab 50 €',
    eli10: 'Ab GENAU 50 € soll der Versand 0 € kosten (sonst 5 €). Im Code steckt ein typischer IHK-Grenzfall-Fehler – finde und repariere ihn!',
    fnName: 'berechneGesamt',
    starterCode: `// Ab 50 € ist der Versand gratis (0 €), darunter 5 €!
function berechneGesamt(warenkorb) {
  let versand = 5;
  if (warenkorb > 50) {
    versand = 0;
  }
  return warenkorb + versand;
}`,
    tests: [
      { label: 'Unter Grenze (49 € → 54 €)', args: [49], expected: 54, hintOnFail: 'Unter 50 € müssen 5 € Versand drauf.' },
      { label: 'Exakter Grenzfall (50 € → 50 €!)', args: [50], expected: 50, hintOnFail: 'Aha! Bei genau 50 € ist > falsch – nutze >= 50!' },
      { label: 'Über Grenze (51 € → 51 €)', args: [51], expected: 51, hintOnFail: 'Über 50 € ist Versand gratis.' },
    ],
  },
  {
    id: 'bug_swap',
    title: '2. Cola & Fanta: Dreieckstausch reparieren',
    eli10: 'Die Funktion soll die beiden Zahlen im Array [a, b] vertauschen – aber ohne das leere 3. Glas „temp“ überschreibt sie sich selbst!',
    fnName: 'tausche',
    starterCode: `// Tausche arr[0] und arr[1] und gib arr zurück!
function tausche(arr) {
  arr[0] = arr[1];
  arr[1] = arr[0];
  return arr;
}`,
    tests: [
      { label: 'tausche([10, 20]) → [20, 10]', args: [[10, 20]], expected: [20, 10], hintOnFail: 'Merke dir arr[0] zuerst in "let temp = arr[0];"!' },
      { label: 'tausche([7, 3]) → [3, 7]', args: [[7, 3]], expected: [3, 7], hintOnFail: 'Nach arr[0] = arr[1] muss arr[1] = temp kommen.' },
    ],
  },
  {
    id: 'bug_bubblesort',
    title: '3. Off-by-One-Bug im Bubblesort',
    eli10: 'Dieser Bubblesort crasht mit „Index-Out-of-Bounds“, weil j + 1 über das Ende des Arrays hinausgreift! Repariere die Schleifengrenze.',
    fnName: 'bubblesort',
    starterCode: `// Repariere den Index-Fehler in der inneren Schleife!
function bubblesort(a) {
  for (let i = 0; i < a.length; i++) {
    for (let j = 0; j < a.length; j++) {
      if (a[j] > a[j + 1]) {
        let temp = a[j];
        a[j] = a[j + 1];
        a[j + 1] = temp;
      }
    }
  }
  return a;
}`,
    tests: [
      { label: 'Unsortiert [4, 1, 3, 2]', args: [[4, 1, 3, 2]], expected: [1, 2, 3, 4], hintOnFail: 'Die innere Schleife darf nur bis j < a.length - 1 - i laufen!' },
      { label: 'Bereits sortiert [1, 2, 3]', args: [[1, 2, 3]], expected: [1, 2, 3] },
      { label: 'Ein Element [9]', args: [[9]], expected: [9] },
      { label: 'Leeres Array []', args: [[]], expected: [] },
    ],
  },
  {
    id: 'bug_sum',
    title: '4. Eigene Funktion: Alle geraden Zahlen summieren',
    eli10: 'Schreibe (oder vervollständige) die Funktion summeGerade(arr), die alle geraden Zahlen (x % 2 == 0) zusammenzählt!',
    fnName: 'summeGerade',
    starterCode: `// Addiere nur die geraden Zahlen (Modulo: zahl % 2 == 0)!
function summeGerade(arr) {
  let summe = 0;
  for (let i = 0; i < arr.length; i++) {
    // Tipp: if (arr[i] % 2 == 0) { summe += arr[i]; }
  }
  return summe;
}`,
    tests: [
      { label: '[1, 2, 3, 4, 5, 6] → 12', args: [[1, 2, 3, 4, 5, 6]], expected: 12, hintOnFail: 'Prüfe mit if (arr[i] % 2 == 0) und addiere zu summe!' },
      { label: '[7, 9] → 0 (keine geraden)', args: [[7, 9]], expected: 0 },
      { label: '[] → 0 (leeres Array)', args: [[]], expected: 0 },
    ],
  },
];

export const PROGRAMMING_QUESTS = [
  {
    id: 'p1',
    title: 'Q1: Versandkosten & Bauplan (PAP/NS)',
    goal: 'Führe im Tab „Grundlagen“ das Versandkosten-Szenario mit genau 50 € bis zum Ende aus und schaue dir das Struktogramm oder PAP an.',
    hint: 'Tab 1 → Warenkorb 50 € → links auf „🧱 Struktogramm“ oder „🔀 PAP“ klicken → bis zum letzten Schritt durchklicken.',
    check: (st) => st.events.has('basics:shipping_50_done') && st.events.has('view:diagram_seen'),
  },
  {
    id: 'p2',
    title: 'Q2: Saftpresse & Zimmerschlüssel',
    goal: 'Durchlaufe „Call-by-Value vs. Reference“ bis zum Ende und sieh, warum die Zahl heil bleibt, aber das Array [1, 2, 99] wächst.',
    hint: 'Tab 1 → Szenario „Saftpresse & Zimmerschlüssel“ wählen und bis zum letzten Schritt abspielen.',
    check: (st) => st.events.has('basics:val_ref_done'),
  },
  {
    id: 'p3',
    title: 'Q3: Matroschka-Rekursion (4!)',
    goal: 'Führe die Rekursion fakultaet(4) bis zur Abbruchbedingung und zum Endergebnis 24 aus.',
    hint: 'Tab 1 → Szenario „Matroschka-Rekursion“ wählen und bis Schritt „Endergebnis 24“ laufen lassen.',
    check: (st) => st.events.has('basics:recursion_done'),
  },
  {
    id: 'p4',
    title: 'Q4: Schließfach-Methoden',
    goal: 'Nutze im Tab „Arrays“ mindestens 3 verschiedene Methoden (z. B. push, insert, remove, pop oder indexOf).',
    hint: 'Tab 2 → Klicke oben bei der 1D-Liste auf „+ push“, „📥 insert“ und „🗑️ remove“ oder „🔍 indexOf“.',
    check: (st) => st.arrayOpsCount >= 3,
  },
  {
    id: 'p5',
    title: 'Q5: Messreihe & Halbier-Trick',
    goal: 'Teste filter oder map auf der Liste UND führe die „Binäre Suche“ (Halbier-Trick) einmal bis zum Treffer aus.',
    hint: 'Tab 2 → Klicke auf „🎯 filter“ oder „✨ map“ und starte dann „✂️ Binäre Suche“ bis zum Treffer.',
    check: (st) => st.events.has('arrays:transform_used') && st.events.has('arrays:bsearch_done'),
  },
  {
    id: 'p6',
    title: 'Q6: Kinosaal (2D-Array)',
    goal: 'Starte im Tab „Arrays“ die 2D-Kinosaal-Suche und finde den ersten freien Sitz mit verschachtelten Schleifen.',
    hint: 'Tab 2 → Button „🎬 2D-Kinosaal starten“ und bis zum Fund (1, 1) durchlaufen lassen.',
    check: (st) => st.events.has('arrays:matrix_done'),
  },
  {
    id: 'p7',
    title: 'Q7: Pfannkuchen, Eis & Zahlen-Baum',
    goal: 'Probiere im Tab „Arrays“ unten mindestens zwei der IHK-Datenstrukturen aus (Stack, Queue, HashMap oder Binärbaum).',
    hint: 'Tab 2 → Scrolle zu „IHK-Datenstrukturen“ und drücke z. B. bei Stack (+ drauf), Queue (+ anstellen) oder Binärbaum (Einfügen/Suchen).',
    check: (st) => st.dataStructuresUsed.size >= 2,
  },
  {
    id: 'p8',
    title: 'Q8: Cola & Fanta (Bubblesort)',
    goal: 'Sortiere im Tab „Sortieren“ eine unsortierte Liste mit Bubblesort bis zum Ende und beobachte das „temp“-Glas.',
    hint: 'Tab 3 → Preset „Unsortiert [5,2,8,1,4]“ → Play ▶ bis „Fertig sortiert“.',
    check: (st) => st.events.has('sort:bubble_unsorted_done'),
  },
  {
    id: 'p9',
    title: 'Q9: Feierabend-Flag & Big-O',
    goal: 'Erlebe den O(n)-Frühabbruch auf einer bereits sortierten Liste UND vergleiche mit „Umgekehrt“ oder Selection/Insertion Sort.',
    hint: 'Tab 3 → Preset „Schon sortiert [1,2,3,4,5]“ durchlaufen lassen, dann „Umgekehrt“ oder Selection Sort testen.',
    check: (st) => st.events.has('sort:early_exit_seen') && st.events.has('sort:comparison_seen'),
  },
  {
    id: 'p10',
    title: 'Q10: Wasserwelle (BFS) vs. Wollfaden (DFS)',
    goal: 'Löse im Tab „Pathfinding“ eine Karte einmal mit BFS und einmal mit DFS, um Weglänge & Verhalten zu vergleichen.',
    hint: 'Tab 4 → Wähle „BFS (Wasserwelle)“ → Play bis Schatz gefunden, danach „DFS (Wollfaden)“ → Play bis Schatz gefunden.',
    check: (st) => st.events.has('pf:bfs_done') && st.events.has('pf:dfs_done'),
  },
  {
    id: 'p11',
    title: 'Q11: Schatzsuche mit A-Stern (A*)',
    goal: 'Finde den optimalen Weg auf einer Karte mit A-Stern (A*) UND vergleiche die geprüften Felder mit Dijkstra.',
    hint: 'Tab 4 → Karte „2. Sumpf vs. Umweg“ → erst A-Stern (A*) bis zum Ziel, dann Dijkstra bis zum Ziel laufen lassen!',
    check: (st) => st.events.has('pf:astar_done') && st.events.has('pf:dijkstra_done'),
  },
  {
    id: 'p12',
    title: 'Q12: IHK-Bug-Detektiv',
    goal: 'Repariere im Tab „Werkstatt“ mindestens eine IHK-Bug-Jagd-Aufgabe, bis alle Test-Ampeln grün leuchten!',
    hint: 'Tab 5 → z. B. Aufgabe 1: Ändere „warenkorb > 50“ zu „warenkorb >= 50“ und klicke „🚦 Test-Ampel prüfen“.',
    check: (st) => st.events.has('workshop:challenge_passed'),
  },
];
