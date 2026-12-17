/**
 * MySQL-Trainer Quests (8), Guided Tour (6 steps), and Beginner Glossary (9 terms).
 */

export const MYSQL_GLOSSARY = [
  {
    id: 'pk',
    term: 'Primärschlüssel (PRIMARY KEY)',
    badge: '🔑 Eindeutige ID',
    simple: 'Identifiziert jede Zeile einer Tabelle eindeutig. Kein Wert darf doppelt vorkommen.',
    analogy: 'Wie die Schüler-Ausweisnummer – jeder Schüler hat genau eine eindeutige Nummer.',
    inApp: 'Goldenes Schlüssel-Symbol 🔑 im ER-Diagramm (Schueler.id, AG.id).',
  },
  {
    id: 'fk',
    term: 'Fremdschlüssel (FOREIGN KEY)',
    badge: '🔗 Verknüpfung',
    simple: 'Verweist auf den Primärschlüssel einer anderen Tabelle und verhindert ungültige Verweise.',
    analogy: 'Auf dem Anmeldezettel steht eine AG-Nummer – die Datenbank prüft, ob es diese AG wirklich gibt!',
    inApp: 'Anmeldung.ag_id → AG.id (teste INSERT mit ag_id=99, um den Schutz live zu sehen!).',
  },
  {
    id: 'inner_join',
    term: 'INNER JOIN',
    badge: '🤝 Nur Paare',
    simple: 'Verbindet zwei Tabellen über gemeinsame Schlüssel – behält NUR Zeilen, die auf beiden Seiten einen Partner haben.',
    analogy: 'Nur AGs mit mindestens einem angemeldeten Schüler erscheinen (Schach fehlt!).',
    inApp: 'Vergleiche INNER JOIN vs. LEFT JOIN in den Schnell-Beispielen!',
  },
  {
    id: 'left_join',
    term: 'LEFT JOIN',
    badge: '⬅️ Alle Links + NULL',
    simple: 'Behält ALLE Zeilen der linken Tabelle – auch wenn rechts kein Partner existiert (dort steht dann NULL).',
    analogy: 'Alle AGs auflisten, auch die leere Schach-AG mit 0 Anmeldungen.',
    inApp: 'SELECT AG.titel, COUNT(Anmeldung.schueler_id) FROM AG LEFT JOIN Anmeldung ON AG.id = Anmeldung.ag_id GROUP BY AG.titel',
  },
  {
    id: 'where_having',
    term: 'WHERE vs. HAVING',
    badge: '🔍 Filter',
    simple: 'WHERE filtert einzelne Zeilen VOR dem Gruppieren. HAVING filtert ganze Gruppen NACH GROUP BY (z. B. COUNT >= 2).',
    analogy: 'Erst einzelne Äpfel aussortieren (WHERE), dann in Körbe packen (GROUP BY), dann nur volle Körbe wählen (HAVING).',
    inApp: 'Schau dir Schritt 3 (WHERE) vs. Schritt 5 (HAVING) in der Live-Pipeline an!',
  },
  {
    id: 'group_by',
    term: 'GROUP BY & COUNT()',
    badge: '📦 Gruppieren',
    simple: 'Fasst Zeilen mit demselben Wert in Gruppen zusammen, um pro Gruppe zu zählen (COUNT) oder Summen/Durchschnitte zu bilden.',
    analogy: 'Alle Anmeldezettel nach AG-Name auf Stapel sortieren und jeden Stapel zählen.',
    inApp: 'Pipeline-Schritt 4 zeigt jede Gruppe als zusammengefasste Zeile.',
  },
  {
    id: 'transaction',
    term: 'Transaktion (BEGIN / COMMIT / ROLLBACK)',
    badge: '🛡️ Alles oder Nichts',
    simple: 'Bündelt mehrere Änderungen zu einer Einheit: Mit COMMIT wird alles gespeichert, mit ROLLBACK alles verworfen.',
    analogy: 'Banküberweisung: Abbuchen und Gutschreiben passieren gemeinsam – oder gar nicht.',
    inApp: 'Starte BEGIN, führe ein UPDATE aus und teste ROLLBACK vs. COMMIT!',
  },
  {
    id: 'index',
    term: 'Index & EXPLAIN',
    badge: '⚡ Turbo-Suche',
    simple: 'Ein Index ist ein sortiertes Inhaltsverzeichnis für eine Spalte. Statt alle Zeilen zu durchsuchen (Full Table Scan), springt MySQL direkt hin.',
    analogy: 'Stichwortverzeichnis hinten im Buch statt Seite 1 bis 500 durchblättern.',
    inApp: 'Teste EXPLAIN vor und nach „CREATE INDEX idx_ag ON Anmeldung(ag_id)“!',
  },
];

export const MYSQL_TOUR_STEPS = [
  {
    id: 'mt1-welcome',
    title: 'Willkommen in der Schul-AGs Datenbank!',
    badge: 'ER-Schema',
    targetSelector: '#er-box',
    explanation:
      'Oben siehst du unsere 3 Tabellen: Schueler, AG und die Verbindungstabelle Anmeldung. So sind Daten sauber normalisiert – ohne doppelte Namen oder AG-Titel! Besonderer Trick: Die AG „Schach“ hat absichtlich 0 Anmeldungen.',
    whyItMatters: 'An genau dieser leeren Schach-AG siehst du gleich den Unterschied zwischen INNER JOIN und LEFT JOIN!',
    demoLabel: null,
    demoKey: null,
  },
  {
    id: 'mt2-pipeline',
    title: 'Schritt 1: Wie MySQL eine Abfrage wirklich ausführt',
    badge: '⚙️ SQL-Pipeline',
    targetSelector: '#pipeline-panel',
    explanation:
      'Obwohl wir SELECT ganz vorne schreiben, arbeitet MySQL in dieser Reihenfolge: FROM → JOIN → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT. Rechts kannst du jeden einzelnen Schritt durchklicken!',
    whyItMatters: 'Das erklärt sofort, warum WHERE vor GROUP BY greift und HAVING erst danach!',
    demoLabel: '▶ Live vorführen: Filter + Sortieren',
    demoKey: 'demo_where_order',
  },
  {
    id: 'mt3-joins',
    title: 'Schritt 2: INNER JOIN vs. LEFT JOIN (Wo ist Schach?)',
    badge: '🤝 JOINs',
    targetSelector: '#result-panel',
    explanation:
      'Beim INNER JOIN fallen AGs ohne Anmeldung (Schach) komplett weg. Beim LEFT JOIN ab AG bleibt Schach erhalten – rechts steht NULL, und COUNT(Anmeldung.schueler_id) zählt korrekt 0!',
    whyItMatters: 'Einer der häufigsten Stolpersteine in SQL-Prüfungen – hier siehst du es direkt vor dir.',
    demoLabel: '▶ Live vorführen: LEFT JOIN + COUNT',
    demoKey: 'demo_left_join',
  },
  {
    id: 'mt4-fk',
    title: 'Schritt 3: Fremdschlüssel-Schutz (FOREIGN KEY 🔒)',
    badge: '🔗 Integrität',
    targetSelector: '#sql-editor',
    explanation:
      'Versuchst du eine Anmeldung für eine nicht existierende AG (z. B. ag_id = 99) einzufügen, blockiert MySQL das automatisch durch den Foreign Key.',
    whyItMatters: 'So können keine kaputten „Waisen-Datensätze“ in deiner Datenbank entstehen.',
    demoLabel: '▶ Live testen: Ungültige AG-ID 99',
    demoKey: 'demo_fk_block',
  },
  {
    id: 'mt5-index',
    title: 'Schritt 4: Full Table Scan vs. Index (EXPLAIN)',
    badge: '⚡ Index',
    targetSelector: '#result-panel',
    explanation:
      'Mit EXPLAIN fragst du MySQL: „Wie suchst du diese Daten?“ Ohne Index prüft es jede Zeile (Full Table Scan 🐢). Nach CREATE INDEX springt es direkt hin (Index Lookup ⚡)!',
    whyItMatters: 'Bei 1 Million Zeilen macht ein guter Index Abfragen oft 1000x schneller.',
    demoLabel: '▶ Live vorführen: EXPLAIN + Index',
    demoKey: 'demo_index',
  },
];

export const MYSQL_QUESTS = [
  {
    id: 'm1-select-all',
    title: '1. Alle AGs anzeigen',
    goal: 'Zeige alle Spalten oder Titel aus der Tabelle `AG` an (`SELECT ... FROM AG`).',
    hint: 'Tippe: `SELECT * FROM AG;`',
    check: (sb) => sb.eventLog.some((e) => e.startsWith('sql:select:AG:')),
  },
  {
    id: 'm2-filter-limit',
    title: '2. Filtern, Sortieren & Begrenzen',
    goal: 'Filtere Schüler (z. B. `WHERE klasse = \'10a\'`), sortiere mit `ORDER BY name` und begrenze mit `LIMIT 2`.',
    hint: 'Tippe: `SELECT name, klasse FROM Schueler WHERE klasse = \'10a\' ORDER BY name ASC LIMIT 2;`',
    check: (sb) =>
      sb.eventLog.includes('sql:where') &&
      sb.eventLog.includes('sql:order_by') &&
      sb.eventLog.includes('sql:limit'),
  },
  {
    id: 'm3-inner-join',
    title: '3. INNER JOIN: Wer ist in welcher AG?',
    goal: 'Verbinde `Schueler` und `Anmeldung` (oder `AG` und `Anmeldung`) per `INNER JOIN`.',
    hint: 'Tippe: `SELECT Schueler.name, AG.titel FROM Schueler INNER JOIN Anmeldung ON Schueler.id = Anmeldung.schueler_id INNER JOIN AG ON Anmeldung.ag_id = AG.id;`',
    check: (sb) => sb.eventLog.some((e) => e.startsWith('sql:join:INNER:')),
  },
  {
    id: 'm4-left-join',
    title: '4. LEFT JOIN: Finde die leere Schach-AG!',
    goal: 'Verbinde `AG` per `LEFT JOIN Anmeldung ON AG.id = Anmeldung.ag_id`, sodass auch „Schach“ mit `NULL` (bzw. 0) erscheint.',
    hint: 'Tippe: `SELECT AG.titel, Anmeldung.schueler_id FROM AG LEFT JOIN Anmeldung ON AG.id = Anmeldung.ag_id;`',
    check: (sb) => sb.eventLog.some((e) => e.startsWith('sql:join:LEFT:')),
  },
  {
    id: 'm5-group-having',
    title: '5. Zählen mit GROUP BY & HAVING',
    goal: 'Zähle die Anmeldungen je AG (`GROUP BY AG.titel`) und filtere mit `HAVING COUNT(Anmeldung.schueler_id) >= 2`.',
    hint: 'Tippe: `SELECT AG.titel, COUNT(Anmeldung.schueler_id) AS anzahl FROM AG LEFT JOIN Anmeldung ON AG.id = Anmeldung.ag_id GROUP BY AG.titel HAVING COUNT(Anmeldung.schueler_id) >= 2;`',
    check: (sb) => sb.eventLog.includes('sql:group_by') && sb.eventLog.includes('sql:having'),
  },
  {
    id: 'm6-fk-protect',
    title: '6. Fremdschlüssel-Schutz testen & gültig anmelden',
    goal: 'Teste erst eine ungültige Anmeldung (`ag_id = 99` – wird blockiert!) und melde dann Sara (`schueler_id = 4`) für Schach (`ag_id = 3`) an.',
    hint: '1. `INSERT INTO Anmeldung (schueler_id, ag_id) VALUES (4, 99);`  2. `INSERT INTO Anmeldung (schueler_id, ag_id) VALUES (4, 3);`',
    check: (sb) =>
      sb.eventLog.some((e) => e.startsWith('sql:fk_blocked:')) &&
      sb.eventLog.includes('sql:insert:Anmeldung'),
  },
  {
    id: 'm7-transaction',
    title: '7. Transaktion: erst ROLLBACK, dann COMMIT',
    goal: 'Starte `BEGIN`, ändere einen Raum (`UPDATE AG SET raum = \'R999\' WHERE id = 1`), brich mit `ROLLBACK` ab, und bestätige danach eine Änderung mit `COMMIT`.',
    hint: '1. `BEGIN` → `UPDATE AG SET raum = \'R999\' WHERE id = 1` → `ROLLBACK`  2. `BEGIN` → `UPDATE AG SET raum = \'R105\' WHERE id = 1` → `COMMIT`',
    check: (sb) => sb.eventLog.includes('sql:rollback') && sb.eventLog.includes('sql:commit'),
  },
  {
    id: 'm8-index-explain',
    title: '8. Performance-Boost mit Index & EXPLAIN',
    goal: 'Lege einen Index auf `Anmeldung(ag_id)` an (`CREATE INDEX idx_ag ON Anmeldung(ag_id)`) und prüfe mit `EXPLAIN SELECT * FROM Anmeldung WHERE ag_id = 1`.',
    hint: '1. `CREATE INDEX idx_ag ON Anmeldung(ag_id);`  2. `EXPLAIN SELECT * FROM Anmeldung WHERE ag_id = 1;`',
    check: (sb) =>
      sb.eventLog.some((e) => e.startsWith('sql:create_index:')) &&
      sb.eventLog.some((e) => e.startsWith('sql:explain_index:')),
  },
];
