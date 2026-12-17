import assert from 'node:assert/strict';
import { MySQLSandbox } from '../trainers/mysql/js/sql_engine.js';
import { MYSQL_GLOSSARY, MYSQL_QUESTS, MYSQL_TOUR_STEPS } from '../trainers/mysql/js/mysql_content.js';

const sb = new MySQLSandbox();

// 1. SELECT all AGs (Quest 1)
const r1 = sb.execute('SELECT * FROM AG;');
assert.equal(r1.ok, true);
assert.equal(r1.rows.length, 3);
assert.equal(MYSQL_QUESTS[0].check(sb), true);

// 2. WHERE + ORDER BY + LIMIT (Quest 2)
const r2 = sb.execute("SELECT name, klasse FROM Schueler WHERE klasse = '10a' ORDER BY name ASC LIMIT 2;");
assert.equal(r2.ok, true);
assert.equal(r2.rows.length, 2);
assert.equal(r2.rows[0].name, 'Ben');
assert.equal(MYSQL_QUESTS[1].check(sb), true);

// 3. INNER JOIN misses empty Schach AG (Quest 3)
const r3 = sb.execute('SELECT AG.titel, COUNT(Anmeldung.schueler_id) AS n FROM AG INNER JOIN Anmeldung ON AG.id = Anmeldung.ag_id GROUP BY AG.titel;');
assert.equal(r3.ok, true);
assert.equal(r3.rows.length, 2);
assert.equal(MYSQL_QUESTS[2].check(sb), true);

// 4. LEFT JOIN keeps Schach with count 0! (Quest 4)
const r4 = sb.execute('SELECT AG.titel, COUNT(Anmeldung.schueler_id) AS n FROM AG LEFT JOIN Anmeldung ON AG.id = Anmeldung.ag_id GROUP BY AG.titel;');
assert.equal(r4.ok, true);
assert.equal(r4.rows.length, 3);
assert.equal(r4.rows.find((x) => x.titel === 'Schach').n, 0);
assert.ok(r4.pipeline.length >= 4);
assert.equal(MYSQL_QUESTS[3].check(sb), true);

// 5. GROUP BY + HAVING >= 2 (Quest 5)
const r5 = sb.execute('SELECT AG.titel, COUNT(Anmeldung.schueler_id) AS n FROM AG LEFT JOIN Anmeldung ON AG.id = Anmeldung.ag_id GROUP BY AG.titel HAVING COUNT(Anmeldung.schueler_id) >= 2;');
assert.equal(r5.ok, true);
assert.equal(r5.rows.length, 2);
assert.equal(MYSQL_QUESTS[4].check(sb), true);

// 6. FK blocks invalid ag_id=99, allows valid ag_id=3 (Quest 6)
assert.equal(sb.execute('INSERT INTO Anmeldung (schueler_id, ag_id) VALUES (4, 99);').ok, false);
assert.equal(sb.execute('INSERT INTO Anmeldung (schueler_id, ag_id) VALUES (4, 3);').ok, true);
assert.equal(MYSQL_QUESTS[5].check(sb), true);

// 7. Transaction ROLLBACK vs COMMIT (Quest 7)
assert.equal(sb.execute('BEGIN').ok, true);
assert.equal(sb.execute("UPDATE AG SET raum = 'R999' WHERE id = 1").ok, true);
assert.equal(sb.db.tables.AG.rows[0].raum, 'R999');
assert.equal(sb.execute('ROLLBACK').ok, true);
assert.equal(sb.db.tables.AG.rows[0].raum, 'R101');
assert.equal(sb.execute('BEGIN').ok, true);
assert.equal(sb.execute("UPDATE AG SET raum = 'R105' WHERE id = 1").ok, true);
assert.equal(sb.execute('COMMIT').ok, true);
assert.equal(sb.db.tables.AG.rows[0].raum, 'R105');
assert.equal(MYSQL_QUESTS[6].check(sb), true);

// 8. EXPLAIN Full Table Scan -> CREATE INDEX -> EXPLAIN Index Lookup (Quest 8)
const ex1 = sb.execute('EXPLAIN SELECT * FROM Anmeldung WHERE ag_id = 1;');
assert.ok(ex1.rows[0].access_type.includes('FULL TABLE SCAN'));
assert.equal(sb.execute('CREATE INDEX idx_ag ON Anmeldung(ag_id);').ok, true);
const ex2 = sb.execute('EXPLAIN SELECT * FROM Anmeldung WHERE ag_id = 1;');
assert.ok(ex2.rows[0].access_type.includes('INDEX LOOKUP'));
assert.equal(MYSQL_QUESTS[7].check(sb), true);

assert.ok(MYSQL_TOUR_STEPS.length >= 5);
assert.ok(MYSQL_GLOSSARY.length >= 8);

// 9. Regression checks from code-reviewer: IN (...), invalid WHERE rejected, UPDATE PK FK-check
const rIn = sb.execute("SELECT name FROM Schueler WHERE id IN (1, 3) ORDER BY id ASC;");
assert.equal(rIn.ok, true);
assert.equal(rIn.rows.length, 2);
assert.equal(sb.execute("SELECT * FROM Schueler WHERE ???INVALID???;").ok, false);
assert.equal(sb.execute("UPDATE Schueler SET id = 99 WHERE id = 1;").ok, false);
assert.equal(sb.execute("UPDATE Schueler SET id = 2 WHERE id = 4;").ok, false);

console.log('TEST_MYSQL_TRAINER_PASSED (8/8 Quests + Pipeline + INNER/LEFT JOIN + FK + Transactions + Index/EXPLAIN + Regressions)');
