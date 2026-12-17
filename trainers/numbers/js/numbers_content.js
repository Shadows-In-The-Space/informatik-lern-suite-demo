/**
 * Adult-friendly ELI5 Guided Tour, 10-Term Glossary & 8 Practical IHK Quests
 * for Zahlensysteme & Datengrößen Trainer ("Eine Lagermenge, drei Anzeigen").
 */

export const NUMBERS_TOUR_STEPS = [
  {
    id: 'numt1-welcome',
    badge: 'Überblick',
    title: 'Willkommen im Lager: Eine Menge, vier Anzeigen!',
    targetSelector: '.topbar',
    explanation:
      'Stell dir eine Kiste mit 26 Schrauben im Lager vor: Egal ob auf dem Etikett „26“ (Dezimal), „00011010“ (Binär), „1A“ (Hexadezimal) oder „32“ (Oktal) steht – in der Kiste liegen immer exakt 26 Schrauben! Computer sprechen nicht „andere Zahlen“, sondern schreiben dieselbe Menge einfach mit Strom-an/Strom-aus-Schaltern. Hier probierst du alles gefahrlos aus – mit Reset (↺) startest du jederzeit neu.',
    whyItMatters:
      'Du kannst diese Tour oben rechts jederzeit über „🎓 Tour“ ein- oder ausschalten – und über „📖 Begriffe“ jedes Wort einfach nachschlagen.',
    demoLabel: null,
    demoKey: null,
  },
  {
    id: 'numt2-switches',
    badge: '💡 8-Bit-Schalter',
    title: 'Schritt 1: Die 8 Lichtschalter (128 · 64 · 32 · 16 · 8 · 4 · 2 · 1)',
    targetSelector: '#num-stage',
    explanation:
      'Ein einzelner Lichtschalter kennt nur 0 (aus) und 1 (an) – das ist 1 Bit. Acht Schalter nebeneinander bilden 1 Byte. Von rechts nach links verdoppelt sich der Wert jedes Schalters: 1, 2, 4, 8, 16, 32, 64, 128. Für die Zahl 42 schaltest du einfach die Lampen 32 + 8 + 2 an – alle anderen bleiben aus! Schaltest du alle 8 an, ergibt die Summe exakt 255.',
    whyItMatters:
      'Genau deshalb enden IPv4-Zahlenblöcke (0–255) und RGB-Farbwerte immer bei 255 – mehr passt nicht in 8 Bit!',
    demoLabel: '▶ Live vorführen: Zahl 42 auf den Schaltern zeigen',
    demoKey: 'demo_switches',
  },
  {
    id: 'numt3-hex',
    badge: '0x Hexadezimal',
    title: 'Schritt 2: Der 4-Bit-Trick – warum Profis Hex lieben',
    targetSelector: '#num-stage',
    explanation:
      'Lange Ketten wie „11111111“ kann kein Mensch auf einen Blick lesen. Deshalb fasst das Hexadezimalsystem (Basis 16: Ziffern 0–9 und A=10 bis F=15) immer genau 4 Bits zu EINER einzigen Ziffer zusammen! Aus „1111 1111“ wird blitzschnell „FF“ (= 255). Und das Oktalsystem (Basis 8: Ziffern 0–7) fasst 3 Bits zusammen – genau wie bei Linux chmod 755!',
    whyItMatters:
      'Mit dem 4-Bit-Trick liest du Web-Farbcodes (#FF8800), MAC-Adressen und Speicherwerte im Handumdrehen.',
    demoLabel: '▶ Live vorführen: 0xFF = 255 (alle 8 Lampen an)',
    demoKey: 'demo_hex_ff',
  },
  {
    id: 'numt4-logic',
    badge: '⚙️ Bit-Logik',
    title: 'Schritt 3: AND, OR, XOR & NOT – die Brücke zu Netzwerken & Linux',
    targetSelector: '#num-tabs',
    explanation:
      'Im Tab „Bit-Logik“ legst du zwei Bytes wie zwei Lochkarten übereinander und prüfst Stelle für Stelle: AND lässt nur eine 1 durch, wenn BEIDE Bits 1 sind (genau so berechnet dein PC Subnetzmasken und Linux die umask!). OR schaltet Bits ein, NOT dreht jedes Bit um, und XOR liefert 1 bei ungleichen Bits – die Grundlage vieler Verschlüsselungen!',
    whyItMatters:
      'Wenn du Bit-Logik einmal visuell gesehen hast, verstehst du plötzlich Subnetzmasken, umask und Krypto-XOR gleichzeitig.',
    demoLabel: '▶ Live vorführen: Subnetz-Maske 192 AND 224 berechnen',
    demoKey: 'demo_logic',
  },
  {
    id: 'numt5-utf8',
    badge: '🔤 ASCII & UTF-8',
    title: 'Schritt 4: Warum ein „ä“ mehr Bytes braucht als ein „A“',
    targetSelector: '#num-tabs',
    explanation:
      'Computer speichern auch Buchstaben nur als Bytes. In der alten englischen ASCII-Tabelle passte jeder Buchstabe (A–Z, 0–9) in genau 1 Byte (z. B. A = 0x41). Für deutsche Umlaute (ä, ö, ü), das €-Zeichen und Emojis nutzt die ganze Welt heute UTF-8: ASCII bleibt sparsam 1 Byte, Umlaute belegen 2 Bytes, € belegt 3 Bytes und ein Emoji wie 🚀 ganze 4 Bytes!',
    whyItMatters:
      'Darum entsteht manchmal Zeichensalat („Ã¤“ statt „ä“), wenn ein altes Programm eine UTF-8-Datei fälschlich als 1-Byte-Text liest.',
    demoLabel: '▶ Live vorführen: „Büro 100€ 🚀“ in Bytes zerlegen',
    demoKey: 'demo_utf8',
  },
  {
    id: 'numt6-size',
    badge: '📦 KB vs. KiB',
    title: 'Schritt 5: Die zwei großen IHK-Fallen (1000 vs. 1024 & Bit vs. Byte)',
    targetSelector: '#num-tabs',
    explanation:
      'Hier stolpern selbst Fortgeschrittene: Erstens rechnen Festplatten-Hersteller mit 1000er-Schritten (KB, MB, GB, TB), Betriebssysteme aber oft mit 1024er-Schritten (KiB, MiB, GiB) – darum zeigt eine „1-TB-Platte“ nur ca. 931 GiB an! Zweitens messen Internet-Tarife in Bit/s (Mbit/s), Dateien aber in Byte (MB). Weil 1 Byte = 8 Bit gilt, liefern 100 Mbit/s genau 12,5 MB/s!',
    whyItMatters:
      'Im Tab „Datengrößen & Transfer“ siehst du bei jeder Aufgabe alle 4 Rechenschritte komplett ausgeschrieben – perfekt für IHK AP1.',
    demoLabel: '▶ Live vorführen: IHK-Klassiker 1 KiB bei 8 kbit/s',
    demoKey: 'demo_transfer',
  },
  {
    id: 'numt7-quests',
    badge: '🎯 Loslegen',
    title: 'Schritt 6: 8 Praxis-Quests & komplettes Theorie-Paket bereit!',
    targetSelector: '#num-quests-panel',
    explanation:
      'Unten rechts warten 8 kurze Praxis-Aufgaben – von der Zahl 42 auf den Lichtschaltern über UTF-8-Umlaute bis zum Festplatten-Rätsel mit 1 TB. Oben im Tab „📚 Theorie & Medien“ findest du außerdem Mindmap, Lernkarten, ein Quiz und deinen druckbaren Spickzettel!',
    whyItMatters:
      'Alle gelösten Quests werden automatisch im Hub der Informatik Lern-Suite gezählt.',
    demoLabel: null,
    demoKey: null,
  },
];

export const NUMBERS_GLOSSARY = [
  {
    id: 'bit',
    term: 'Bit (Binary Digit)',
    simple: 'Die kleinste Informationseinheit im Computer: genau 0 (aus) oder 1 (an).',
    analogy: 'Ein einzelner Lichtschalter an der Wand.',
    inApp: 'Jeder der 8 Schalter in der Lichtschalter-Tafel ist genau 1 Bit.',
  },
  {
    id: 'byte',
    term: 'Byte (8 Bit)',
    simple: 'Eine Gruppe aus 8 Bits. Damit lassen sich 2⁸ = 256 verschiedene Zustände darstellen (Werte 0 bis 255).',
    analogy: 'Eine Leiste mit 8 Lichtschaltern nebeneinander – reicht genau für einen ASCII-Buchstaben oder ein IPv4-Oktett.',
    inApp: 'Alle 8 Schalter an = 11111111₂ = 255₁₀ = FF₁₆.',
  },
  {
    id: 'nibble',
    term: 'Nibble (4 Bit = 1 Hex-Ziffer)',
    simple: 'Ein halbes Byte (4 Bits, Werte 0 bis 15). Entspricht exakt einer einzelnen Hexadezimalziffer (0–9, A–F).',
    analogy: 'Eine 4er-Verpackung, damit man lange Binärzahlen mühelos ablesen kann.',
    inApp: 'In der Hex-Ansicht wird jedes Byte farblich in 2 Nibbles aufgeteilt.',
  },
  {
    id: 'hex',
    term: 'Hexadezimalsystem (Basis 16)',
    simple: 'Zahlensystem mit 16 Ziffern: 0–9 sowie A=10, B=11, C=12, D=13, E=14, F=15. Oft mit Präfix 0x geschrieben.',
    analogy: 'Eine Kurzschrift für Binärzahlen: 1 Byte braucht nur noch 2 Zeichen statt 8.',
    inApp: 'Tippe z. B. FF oder 1A direkt in das Hex-Feld ein.',
  },
  {
    id: 'octal',
    term: 'Oktalsystem (Basis 8)',
    simple: 'Zahlensystem mit den Ziffern 0 bis 7 (genau 3 Bits pro Ziffer).',
    analogy: 'Bekannt aus Linux chmod (z. B. 755 = rwx r-x r-x, da 4+2+1 = 7!).',
    inApp: 'Wird live parallel zu Dezimal, Binär und Hex angezeigt.',
  },
  {
    id: 'bitwise',
    term: 'Bit-Logik (AND, OR, XOR, NOT)',
    simple: 'Verknüpfung zweier Binärzahlen Stelle für Stelle ohne Übertrag.',
    analogy: 'Wie zwei übereinandergelegte Lochkarten: AND lässt nur Licht durch, wenn beide Karten ein Loch (1) haben.',
    inApp: 'Im Tab „Bit-Logik-Werkstatt“ mit direkten Beispielen aus Subnetzmaske & umask.',
  },
  {
    id: 'ascii',
    term: 'ASCII (7-Bit-Zeichentabelle)',
    simple: 'Historische Grundtabelle für 128 Zeichen (A–Z, a–z, 0–9, Satzzeichen) – jedes Zeichen ist genau 1 Byte (0x00–0x7F).',
    analogy: 'Das kleine Basis-Alphabet ohne Umlaute und Emojis.',
    inApp: 'Im Tab „ASCII & UTF-8“ leuchten reine ASCII-Zeichen als 1-Byte-Karten.',
  },
  {
    id: 'utf8',
    term: 'UTF-8 (Weltweiter Standard)',
    simple: 'Clevere Codierung für alle Schriftzeichen der Welt: ASCII bleibt 1 Byte, Umlaute (ä, ö, ü) nutzen 2 Bytes, € nutzt 3, Emojis 4 Bytes.',
    analogy: 'Ein flexibler Koffer, der für kleine Dinge klein bleibt und für große Zeichen automatisch Platz schafft.',
    inApp: 'Tippe „Hallo ä€🚀“ im UTF-8-Tab ein und vergleiche Zeichenanzahl vs. Byte-Anzahl.',
  },
  {
    id: 'si_iec',
    term: 'KB (1000) vs. KiB (1024)',
    simple: 'SI-Präfixe (KB, MB, GB, TB) rechnen mit 1000er-Potenzen (10³). IEC-Präfixe (KiB, MiB, GiB, TiB) rechnen mit 1024er-Potenzen (2¹⁰).',
    analogy: 'Wie Meter vs. Fuß: Eine „1 TB“-Platte (10¹² Byte) hat genau 931,32 GiB.',
    inApp: 'Im Tab „Datengrößen & Transfer“ siehst du beide Systeme direkt nebeneinander.',
  },
  {
    id: 'mbit_mb',
    term: 'Mbit/s vs. MB/s (Faktor 8)',
    simple: 'Internetgeschwindigkeiten werden in Megabit/s angegeben, Dateigrößen in Megabyte. Weil 1 Byte = 8 Bit gilt: 100 Mbit/s = 12,5 MB/s!',
    analogy: 'Wenn du 800 Gläser (Bit) hast, sind das 100 volle 8er-Tabletts (Byte).',
    inApp: 'Der Übertragungszeit-Rechner zeigt jeden Multiplikations- und Divisionsschritt transparent an.',
  },
];

export const NUMBERS_QUESTS = [
  {
    id: 'num1',
    title: '1. Die Zahl 42 auf den Lichtschaltern einstellen',
    desc: 'Klicke im Tab „8-Bit-Schalter“ die passenden Schalter an, bis genau Dezimal 42 (Binär 00101010 · Hex 2A) angezeigt wird.',
    hint: '42 = 32 + 8 + 2. Schalte einfach die Lichter 32, 8 und 2 ein (und alle anderen aus)!',
    check: (s) => s.events.includes('value:42'),
  },
  {
    id: 'num2',
    title: '2. Maximalwert eines Bytes (Hex FF = 255)',
    desc: 'Gib im Hexadezimal-Feld „FF“ ein (oder schalte alle 8 Lichter an) und prüfe, warum 255 entsteht.',
    hint: 'Im Hex-Eingabefeld „FF“ eintippen und auf „Aus Hex“ klicken (oder einfach Enter drücken).',
    check: (s) => s.events.includes('hex:FF') || s.events.includes('value:255'),
  },
  {
    id: 'num3',
    title: '3. Eine Oktalzahl (wie bei Linux chmod) umrechnen',
    desc: 'Gib eine Zahl im Oktal-Feld ein (z. B. 755 oder 32) und beobachte die Binär- und Dezimaldarstellung.',
    hint: 'Tippe z. B. „755“ in das Oktal-Feld (Basis 8) und klicke auf „Aus Okt“ (oder Enter).',
    check: (s) => s.events.includes('base:8'),
  },
  {
    id: 'num4',
    title: '4. Bitweises AND wie bei einer Subnetzmaske',
    desc: 'Wechsle in die „Bit-Logik-Werkstatt“ und berechne 192 AND 224 (oder nutze das Subnetz-Preset).',
    hint: 'Tab 2 öffnen, Operation AND mit A=192 und B=224 ausführen (Ergebnis: 192).',
    check: (s) => s.events.includes('logic:and_mask'),
  },
  {
    id: 'num5',
    title: '5. XOR (Entweder-Oder) ausprobieren',
    desc: 'Teste in der Bit-Logik-Werkstatt die Operation XOR – wann genau wird das Ergebnis-Bit eine 1?',
    hint: 'Im Tab 2 einfach auf den Button „XOR“ klicken.',
    check: (s) => s.events.includes('logic:xor_used'),
  },
  {
    id: 'num6',
    title: '6. ASCII (1 Byte) vs. UTF-8 Umlaut (2 Bytes) prüfen',
    desc: 'Untersuche im Tab „ASCII & UTF-8“ ein Wort mit normalen Buchstaben UND Umlauten/Sonderzeichen (z. B. „Büro €“).',
    hint: 'Tab 3 öffnen, z. B. „Hallo ä€“ eingeben und auf „Bytes analysieren“ klicken.',
    check: (s) => s.events.includes('utf8:mixed_bytes'),
  },
  {
    id: 'num7',
    title: '7. IHK-Klassiker: 1 KiB bei 8 kbit/s berechnen',
    desc: 'Berechne im Tab „Datengrößen & Transfer“ die Übertragungszeit von 1 KiB bei 8 kbit/s – warum kommt 1,024 s (und nicht 1,0 s) heraus?',
    hint: 'Tab 4 öffnen: 1 KiB (1024 Byte = 8192 Bit) bei 8 kbit/s (8000 Bit/s) → „Berechnen“ klicken!',
    check: (s) => s.events.includes('size:kib_ihk_classic'),
  },
  {
    id: 'num8',
    title: '8. Festplatten-Rätsel: Warum hat 1 TB nur ~931 GiB?',
    desc: 'Stelle im Datengrößen-Rechner „1 TB“ ein und vergleiche im Umrechnungs-Raster die Werte für GB (1000er) und GiB (1024er).',
    hint: 'Im Tab 4 die Dateigröße auf „1“ und Einheit „TB“ stellen und auf „Berechnen“ klicken.',
    check: (s) => s.events.includes('size:tb_vs_gib'),
  },
];
