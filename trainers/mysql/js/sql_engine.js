/**
 * Zero-dependency Client-Side MySQL Educational Engine with Step-by-Step Pipeline Tracer.
 * Schema: "Schul-AGs" (Schueler, AG, Anmeldung) with strict PK/FK enforcement,
 * Transactions (BEGIN/ROLLBACK/COMMIT), Indexes & EXPLAIN (Full Table Scan vs Index Lookup).
 */

function createInitialDB() {
  return {
    tables: {
      Schueler: {
        columns: ['id', 'name', 'klasse'],
        pk: ['id'],
        fks: [],
        rows: [
          { id: 1, name: 'Mia', klasse: '10a' },
          { id: 2, name: 'Ben', klasse: '10a' },
          { id: 3, name: 'Luka', klasse: '10b' },
          { id: 4, name: 'Sara', klasse: '10b' },
        ],
      },
      AG: {
        columns: ['id', 'titel', 'raum'],
        pk: ['id'],
        fks: [],
        rows: [
          { id: 1, titel: 'Robotik', raum: 'R101' },
          { id: 2, titel: 'Theater', raum: 'Aula' },
          { id: 3, titel: 'Schach', raum: 'R204' },
        ],
      },
      Anmeldung: {
        columns: ['schueler_id', 'ag_id'],
        pk: ['schueler_id', 'ag_id'],
        fks: [
          { col: 'schueler_id', refTable: 'Schueler', refCol: 'id' },
          { col: 'ag_id', refTable: 'AG', refCol: 'id' },
        ],
        rows: [
          { schueler_id: 1, ag_id: 1 }, // Mia -> Robotik
          { schueler_id: 2, ag_id: 1 }, // Ben -> Robotik
          { schueler_id: 1, ag_id: 2 }, // Mia -> Theater
          { schueler_id: 3, ag_id: 2 }, // Luka -> Theater
          // AG 3 (Schach) hat absichtlich 0 Anmeldungen -> ideal fuer INNER vs LEFT JOIN!
        ],
      },
    },
    indexes: [
      { name: 'PRIMARY', table: 'Schueler', column: 'id' },
      { name: 'PRIMARY', table: 'AG', column: 'id' },
    ],
  };
}

function findTableName(tables, raw) {
  const low = (raw || '').trim().toLowerCase();
  return Object.keys(tables).find((k) => k.toLowerCase() === low) || null;
}

function parseSqlLiteral(raw) {
  const t = (raw || '').trim();
  if ((t.startsWith("'") && t.endsWith("'")) || (t.startsWith('"') && t.endsWith('"'))) {
    return t.slice(1, -1);
  }
  if (/^null$/i.test(t)) return null;
  if (t !== '' && !Number.isNaN(Number(t))) return Number(t);
  return t;
}

function resolveField(row, expr, aliases = {}) {
  const clean = expr.trim();
  if (Object.prototype.hasOwnProperty.call(row, clean)) return row[clean];
  const low = clean.toLowerCase();
  if (clean.includes('.')) {
    const [tRef, cRef] = clean.split('.');
    const mapped = aliases[tRef.toLowerCase()] || tRef;
    const key = `${mapped}.${cRef}`;
    const found = Object.keys(row).find((k) => k.toLowerCase() === key.toLowerCase());
    if (found) return row[found];
  }
  // Suffix match (e.g. "name" matches "Schueler.name")
  const suffix = Object.keys(row).find(
    (k) => k.toLowerCase() === low || k.toLowerCase().endsWith('.' + low)
  );
  return suffix ? row[suffix] : undefined;
}

function evalCondition(row, condStr, aliases) {
  if (!condStr || !condStr.trim()) return true;
  const orParts = condStr.split(/\s+OR\s+/i);
  if (orParts.length > 1) return orParts.some((p) => evalCondition(row, p, aliases));
  const andParts = condStr.split(/\s+AND\s+/i);
  if (andParts.length > 1) return andParts.every((p) => evalCondition(row, p, aliases));

  const s = condStr.trim();
  const isNullM = s.match(/^([\w.()]+)\s+IS\s+(NOT\s+)?NULL$/i);
  if (isNullM) {
    const v = resolveField(row, isNullM[1], aliases);
    return isNullM[2] ? v !== null && v !== undefined : v === null || v === undefined;
  }

  const inM = s.match(/^([\w.()]+)\s+(NOT\s+)?IN\s*\(([^)]+)\)$/i);
  if (inM) {
    const v = resolveField(row, inM[1], aliases);
    const items = inM[3].split(',').map((x) => parseSqlLiteral(x));
    const hit = items.some((it) => v == it);
    return inM[2] ? !hit : hit;
  }

  const m = s.match(/^([\w.()*\s]+?)\s*(=|!=|<>|>=|<=|>|<|LIKE)\s*(.+)$/i);
  if (!m) {
    throw new Error(`Unbekannte WHERE/HAVING-Bedingung: "${s}"`);
  }
  const [, leftExpr, opRaw, rightRaw] = m;
  const op = opRaw.toUpperCase();
  const leftVal = resolveField(row, leftExpr.trim(), aliases);
  const rightVal = parseSqlLiteral(rightRaw);

  if (op === 'LIKE') {
    if (leftVal == null) return false;
    const reStr = String(rightVal)
      .replace(/[.+^${}()|[\]\\]/g, '\\$&')
      .replace(/%/g, '.*')
      .replace(/_/g, '.');
    return new RegExp(`^${reStr}$`, 'i').test(String(leftVal));
  }
  if (op === '=') return leftVal == rightVal;
  if (op === '!=' || op === '<>') return leftVal != rightVal;
  if (op === '>') return Number(leftVal) > Number(rightVal);
  if (op === '>=') return Number(leftVal) >= Number(rightVal);
  if (op === '<') return Number(leftVal) < Number(rightVal);
  if (op === '<=') return Number(leftVal) <= Number(rightVal);
  return false;
}

function computeAggregate(rows, fnName, argExpr, aliases) {
  const fn = fnName.toUpperCase();
  if (fn === 'COUNT') {
    if (argExpr.trim() === '*') return rows.length;
    return rows.filter((r) => {
      const v = resolveField(r, argExpr, aliases);
      return v !== null && v !== undefined;
    }).length;
  }
  const nums = rows
    .map((r) => resolveField(r, argExpr, aliases))
    .filter((v) => v !== null && v !== undefined && !Number.isNaN(Number(v)))
    .map(Number);
  if (nums.length === 0) return 0;
  if (fn === 'SUM') return nums.reduce((a, b) => a + b, 0);
  if (fn === 'AVG') return Number((nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(2));
  if (fn === 'MIN') return Math.min(...nums);
  if (fn === 'MAX') return Math.max(...nums);
  return 0;
}

export class MySQLSandbox {
  constructor() {
    this.undoStack = [];
    this.reset();
  }

  reset() {
    this.db = createInitialDB();
    this.txSnapshot = null; // non-null when inside BEGIN transaction
    this.lastPipeline = [];
    this.lastResult = null;
    this.undoStack = [];
    this.eventLog = [];
    this.history = [];
  }

  snapshot() {
    return {
      db: structuredClone(this.db),
      txSnapshot: structuredClone(this.txSnapshot),
      eventLog: [...this.eventLog],
    };
  }

  pushSnapshot(snap) {
    this.undoStack.push(snap);
    if (this.undoStack.length > 40) this.undoStack.shift();
  }

  restoreSnapshot(snap) {
    this.db = structuredClone(snap.db);
    this.txSnapshot = structuredClone(snap.txSnapshot);
    this.eventLog = [...snap.eventLog];
  }

  undo() {
    if (this.undoStack.length === 0) return false;
    this.restoreSnapshot(this.undoStack.pop());
    return true;
  }

  execute(rawSql) {
    const sql = (rawSql || '').trim().replace(/;+\s*$/, '');
    if (!sql) return { ok: true, message: '', columns: [], rows: [], pipeline: [] };
    this.history.push(sql);

    // Transaction controls
    if (/^(BEGIN|START\s+TRANSACTION)$/i.test(sql)) {
      if (this.txSnapshot) {
        return { ok: false, error: 'Es laeuft bereits eine Transaktion! Beende sie mit COMMIT oder ROLLBACK.' };
      }
      this.txSnapshot = structuredClone(this.db);
      this.eventLog.push('sql:begin');
      return {
        ok: true,
        message: 'Transaktion gestartet (BEGIN). Aenderungen sind vorlaeufig bis COMMIT oder ROLLBACK.',
        coach: 'Jetzt kannst du Daten aendern und mit ROLLBACK alles sauber zurueckrollen – oder mit COMMIT endgueltig speichern!',
        columns: [],
        rows: [],
        pipeline: [],
      };
    }

    if (/^ROLLBACK$/i.test(sql)) {
      if (!this.txSnapshot) {
        return { ok: false, error: 'Keine aktive Transaktion zum Zurueckrollen (starte erst mit BEGIN).' };
      }
      this.db = structuredClone(this.txSnapshot);
      this.txSnapshot = null;
      this.eventLog.push('sql:rollback');
      return {
        ok: true,
        message: 'ROLLBACK ausgefuehrt – alle Aenderungen seit BEGIN wurden sauber verworfen!',
        coach: 'Genau dafuer gibt es Transaktionen: Bei einem Fehler bleibt die Datenbank zu 100 % konsistent.',
        columns: [],
        rows: [],
        pipeline: [],
      };
    }

    if (/^COMMIT$/i.test(sql)) {
      if (!this.txSnapshot) {
        return { ok: false, error: 'Keine aktive Transaktion zum Bestaetigen (starte erst mit BEGIN).' };
      }
      this.txSnapshot = null;
      this.eventLog.push('sql:commit');
      return {
        ok: true,
        message: 'COMMIT ausgefuehrt – alle Aenderungen der Transaktion sind dauerhaft gespeichert!',
        columns: [],
        rows: [],
        pipeline: [],
      };
    }

    if (/^SHOW\s+TABLES$/i.test(sql)) {
      const rows = Object.keys(this.db.tables).map((t) => ({ Tables_in_schule: t }));
      return { ok: true, columns: ['Tables_in_schule'], rows, message: `${rows.length} Tabellen`, pipeline: [] };
    }

    const descM = sql.match(/^(?:DESCRIBE|DESC)\s+(\w+)$/i);
    if (descM) {
      const tName = findTableName(this.db.tables, descM[1]);
      if (!tName) return { ok: false, error: `Tabelle "${descM[1]}" nicht gefunden.` };
      const tbl = this.db.tables[tName];
      const rows = tbl.columns.map((c) => ({
        Field: c,
        Key: tbl.pk.includes(c) ? 'PRI' : tbl.fks.some((f) => f.col === c) ? 'MUL (FK)' : '',
      }));
      return { ok: true, columns: ['Field', 'Key'], rows, message: `Struktur von ${tName}`, pipeline: [] };
    }

    // CREATE INDEX
    const idxM = sql.match(/^CREATE\s+INDEX\s+(\w+)\s+ON\s+(\w+)\s*\(\s*(\w+)\s*\)$/i);
    if (idxM) {
      const [, idxName, rawTbl, rawCol] = idxM;
      const tName = findTableName(this.db.tables, rawTbl);
      if (!tName) return { ok: false, error: `Tabelle "${rawTbl}" existiert nicht.` };
      const col = this.db.tables[tName].columns.find((c) => c.toLowerCase() === rawCol.toLowerCase());
      if (!col) return { ok: false, error: `Spalte "${rawCol}" existiert nicht in ${tName}.` };
      const snap = this.snapshot();
      this.db.indexes.push({ name: idxName, table: tName, column: col });
      this.eventLog.push(`sql:create_index:${tName}.${col}`);
      this.pushSnapshot(snap);
      return {
        ok: true,
        message: `Index "${idxName}" auf ${tName}(${col}) angelegt!`,
        coach: `Fuehre jetzt "EXPLAIN SELECT * FROM ${tName} WHERE ${col} = ..." aus und vergleiche Index-Suche vs. Full Table Scan!`,
        columns: [],
        rows: [],
        pipeline: [],
      };
    }

    // EXPLAIN SELECT ...
    if (/^EXPLAIN\s+/i.test(sql)) {
      const inner = sql.replace(/^EXPLAIN\s+/i, '');
      const fromM = inner.match(/FROM\s+(\w+)/i);
      const whereM = inner.match(/WHERE\s+(\w+(?:\.\w+)?)\s*=/i);
      const tName = fromM ? findTableName(this.db.tables, fromM[1]) : null;
      if (!tName) return { ok: false, error: 'EXPLAIN erwartet eine SELECT ... FROM <Tabelle> Abfrage.' };
      const colRaw = whereM ? whereM[1].split('.').pop().toLowerCase() : null;
      const matchedIdx = colRaw
        ? this.db.indexes.find((ix) => ix.table === tName && ix.column.toLowerCase() === colRaw)
        : null;
      const rowCount = this.db.tables[tName].rows.length;
      const type = matchedIdx ? 'INDEX LOOKUP ⚡' : 'FULL TABLE SCAN 🐢';
      this.eventLog.push(matchedIdx ? `sql:explain_index:${tName}` : `sql:explain_scan:${tName}`);
      return {
        ok: true,
        columns: ['table', 'access_type', 'used_index', 'rows_scanned'],
        rows: [
          {
            table: tName,
            access_type: type,
            used_index: matchedIdx ? `${matchedIdx.name} (${matchedIdx.column})` : 'NONE',
            rows_scanned: matchedIdx ? 1 : rowCount,
          },
        ],
        message: `Abfrageplan fuer ${tName}: ${type}`,
        coach: matchedIdx
          ? `Volltreffer! Dank Index "${matchedIdx.name}" springt MySQL direkt zur gesuchten Zeile statt alle ${rowCount} Zeilen abzusuchen.`
          : `Ohne Index auf "${colRaw || '?'}" muss MySQL jede einzelne Zeile der Tabelle scannen. Lege einen Index mit CREATE INDEX idx_... ON ${tName}(${colRaw || 'ag_id'}) an!`,
        pipeline: [],
      };
    }

    try {
      // INSERT INTO
      const insM = sql.match(/^INSERT\s+INTO\s+(\w+)\s*\(([^)]+)\)\s*VALUES\s*\(([^)]+)\)$/i);
      if (insM) {
        return this._execInsert(insM[1], insM[2], insM[3]);
      }

      // UPDATE
      const updM = sql.match(/^UPDATE\s+(\w+)\s+SET\s+([\s\S]+?)(?:\s+WHERE\s+([\s\S]+))?$/i);
      if (updM) {
        return this._execUpdate(updM[1], updM[2], updM[3] || '');
      }

      // DELETE
      const delM = sql.match(/^DELETE\s+FROM\s+(\w+)(?:\s+WHERE\s+([\s\S]+))?$/i);
      if (delM) {
        return this._execDelete(delM[1], delM[2] || '');
      }

      // SELECT
      if (/^SELECT\s+/i.test(sql)) {
        return this._execSelect(sql);
      }
    } catch (err) {
      return {
        ok: false,
        error: err.message || 'SQL-Ausfuehrungsfehler',
        coach: 'Pruefe deine WHERE-/HAVING-Bedingung (z. B. spalte = wert, spalte IN (1, 2), spalte IS NULL).',
      };
    }

    return {
      ok: false,
      error: `SQL-Befehl nicht erkannt: "${sql}"`,
      coach: 'Unterstuetzt werden SELECT (inkl. INNER/LEFT JOIN, WHERE, GROUP BY, HAVING, ORDER BY, LIMIT), INSERT, UPDATE, DELETE, BEGIN/COMMIT/ROLLBACK, CREATE INDEX und EXPLAIN.',
    };
  }

  _execInsert(rawTbl, rawCols, rawVals) {
    const tName = findTableName(this.db.tables, rawTbl);
    if (!tName) return { ok: false, error: `Tabelle "${rawTbl}" existiert nicht.` };
    const tbl = this.db.tables[tName];
    const cols = rawCols.split(',').map((c) => c.trim());
    const vals = rawVals.split(',').map((v) => parseSqlLiteral(v));
    if (cols.length !== vals.length) {
      return { ok: false, error: 'Anzahl der Spalten und Werte stimmt nicht ueberein.' };
    }
    const row = {};
    for (const c of tbl.columns) row[c] = null;
    for (let i = 0; i < cols.length; i++) {
      const exact = tbl.columns.find((c) => c.toLowerCase() === cols[i].toLowerCase());
      if (!exact) return { ok: false, error: `Unbekannte Spalte "${cols[i]}" in ${tName}.` };
      row[exact] = vals[i];
    }

    // PK uniqueness check
    const pkExists = tbl.rows.some((r) => tbl.pk.every((pkCol) => r[pkCol] == row[pkCol]));
    if (pkExists) {
      return {
        ok: false,
        error: `PRIMARY KEY Konflikt in ${tName}: Eintrag (${tbl.pk.map((k) => row[k]).join(', ')}) existiert bereits!`,
        coach: 'Ein Primärschlüssel muss eindeutig sein – doppelte Anmeldungen oder IDs lehnt die Datenbank automatisch ab.',
      };
    }

    // Foreign Key check!
    for (const fk of tbl.fks) {
      const refTbl = this.db.tables[fk.refTable];
      const okRef = refTbl.rows.some((rr) => rr[fk.refCol] == row[fk.col]);
      if (!okRef) {
        this.eventLog.push(`sql:fk_blocked:${tName}.${fk.col}`);
        return {
          ok: false,
          error: `FOREIGN KEY Fehler 🔒: ${fk.col}=${row[fk.col]} existiert nicht in ${fk.refTable}.${fk.refCol}!`,
          coach: `Referentielle Integritaet schuetzt deine Daten: Man kann sich nicht fuer eine unbekannte ${fk.refTable}-ID anmelden!`,
        };
      }
    }

    const snap = this.snapshot();
    tbl.rows.push(row);
    this.eventLog.push(`sql:insert:${tName}`);
    if (!this.txSnapshot) this.pushSnapshot(snap);
    return {
      ok: true,
      message: `1 Zeile in ${tName} eingefuegt.`,
      coach: this.txSnapshot ? 'Hinweis: Du bist in einer Transaktion – bestaetige mit COMMIT oder verwirf mit ROLLBACK!' : '',
      columns: tbl.columns,
      rows: [row],
      pipeline: [],
    };
  }

  _execUpdate(rawTbl, setClause, whereClause) {
    const tName = findTableName(this.db.tables, rawTbl);
    if (!tName) return { ok: false, error: `Tabelle "${rawTbl}" existiert nicht.` };
    const tbl = this.db.tables[tName];
    const assignments = setClause.split(',').map((p) => {
      const [k, v] = p.split('=');
      return [k.trim(), parseSqlLiteral(v)];
    });
    const snap = this.snapshot();
    let changed = 0;
    for (let idx = 0; idx < tbl.rows.length; idx++) {
      const r = tbl.rows[idx];
      if (!evalCondition(r, whereClause, {})) continue;
      const candidate = { ...r };
      for (const [k, v] of assignments) {
        const exact = tbl.columns.find((c) => c.toLowerCase() === k.toLowerCase());
        if (!exact) {
          this.restoreSnapshot(snap);
          return { ok: false, error: `Spalte "${k}" existiert nicht in ${tName}.` };
        }
        candidate[exact] = v;
      }
      // Check PK uniqueness and incoming FK references if PK changed
      const pkChanged = tbl.pk.some((pkCol) => candidate[pkCol] != r[pkCol]);
      if (pkChanged) {
        const dup = tbl.rows.some((other, oi) => oi !== idx && tbl.pk.every((pkCol) => other[pkCol] == candidate[pkCol]));
        if (dup) {
          this.restoreSnapshot(snap);
          return { ok: false, error: `PRIMARY KEY Konflikt in ${tName}: Schluessel existiert bereits!` };
        }
        for (const [otherName, otherTbl] of Object.entries(this.db.tables)) {
          for (const fk of otherTbl.fks) {
            if (fk.refTable === tName && otherTbl.rows.some((or) => or[fk.col] == r[fk.refCol])) {
              this.restoreSnapshot(snap);
              this.eventLog.push(`sql:fk_blocked:${otherName}.${fk.col}`);
              return {
                ok: false,
                error: `FOREIGN KEY Schutz 🔒: ${tName}.${fk.refCol}=${r[fk.refCol]} wird noch von ${otherName}.${fk.col} referenziert!`,
              };
            }
          }
        }
      }
      // Check outgoing FKs on updated candidate
      for (const fk of tbl.fks) {
        const refTbl = this.db.tables[fk.refTable];
        if (!refTbl.rows.some((rr) => rr[fk.refCol] == candidate[fk.col])) {
          this.restoreSnapshot(snap);
          this.eventLog.push(`sql:fk_blocked:${tName}.${fk.col}`);
          return {
            ok: false,
            error: `FOREIGN KEY Fehler 🔒: ${fk.col}=${candidate[fk.col]} existiert nicht in ${fk.refTable}.`,
          };
        }
      }
      Object.assign(r, candidate);
      changed++;
    }
    this.eventLog.push(`sql:update:${tName}:${changed}`);
    if (!this.txSnapshot) this.pushSnapshot(snap);
    return {
      ok: true,
      message: `${changed} Zeile(n) in ${tName} aktualisiert.`,
      coach: this.txSnapshot ? 'Aenderung noch in offener Transaktion – teste ROLLBACK oder COMMIT!' : '',
      columns: tbl.columns,
      rows: tbl.rows.slice(0, 10),
      pipeline: [],
    };
  }

  _execDelete(rawTbl, whereClause) {
    const tName = findTableName(this.db.tables, rawTbl);
    if (!tName) return { ok: false, error: `Tabelle "${rawTbl}" existiert nicht.` };
    const tbl = this.db.tables[tName];
    const snap = this.snapshot();
    const toKeep = [];
    let removed = 0;
    for (const r of tbl.rows) {
      if (evalCondition(r, whereClause, {})) {
        // Check if another table references this row via FK
        for (const [otherName, otherTbl] of Object.entries(this.db.tables)) {
          for (const fk of otherTbl.fks) {
            if (fk.refTable === tName && otherTbl.rows.some((or) => or[fk.col] == r[fk.refCol])) {
              this.restoreSnapshot(snap);
              return {
                ok: false,
                error: `FOREIGN KEY Schutz 🔒: Zeile in ${tName} wird noch von ${otherName}.${fk.col} referenziert!`,
              };
            }
          }
        }
        removed++;
      } else {
        toKeep.push(r);
      }
    }
    tbl.rows = toKeep;
    this.eventLog.push(`sql:delete:${tName}:${removed}`);
    if (!this.txSnapshot) this.pushSnapshot(snap);
    return { ok: true, message: `${removed} Zeile(n) aus ${tName} geloescht.`, columns: [], rows: [], pipeline: [] };
  }

  _execSelect(sql) {
    const m = sql.match(/^SELECT\s+([\s\S]+?)\s+FROM\s+([\s\S]+)$/i);
    if (!m) return { ok: false, error: 'Ungueltige SELECT-Syntax. Beispiel: SELECT * FROM AG' };
    const selectPart = m[1].trim();
    let rest = m[2].trim();

    // Extract optional clauses from right to left
    let limitVal = null;
    const limM = rest.match(/\s+LIMIT\s+(\d+)\s*$/i);
    if (limM) { limitVal = Number(limM[1]); rest = rest.slice(0, limM.index).trim(); }

    let orderPart = '';
    const ordM = rest.match(/\s+ORDER\s+BY\s+([\s\S]+)$/i);
    if (ordM) { orderPart = ordM[1].trim(); rest = rest.slice(0, ordM.index).trim(); }

    let havingPart = '';
    const havM = rest.match(/\s+HAVING\s+([\s\S]+)$/i);
    if (havM) { havingPart = havM[1].trim(); rest = rest.slice(0, havM.index).trim(); }

    let groupPart = '';
    const grpM = rest.match(/\s+GROUP\s+BY\s+([\s\S]+)$/i);
    if (grpM) { groupPart = grpM[1].trim(); rest = rest.slice(0, grpM.index).trim(); }

    let wherePart = '';
    const whrM = rest.match(/\s+WHERE\s+([\s\S]+)$/i);
    if (whrM) { wherePart = whrM[1].trim(); rest = rest.slice(0, whrM.index).trim(); }

    // Parse FROM table + optional JOINs
    const joinRe = /\s+(LEFT\s+(?:OUTER\s+)?JOIN|INNER\s+JOIN|JOIN)\s+(\w+)(?:\s+(?:AS\s+)?(\w+))?\s+ON\s+([\w.]+)\s*=\s*([\w.]+)/gi;
    const joins = [];
    let firstJoinIdx = rest.length;
    let jm;
    while ((jm = joinRe.exec(rest)) !== null) {
      if (firstJoinIdx === rest.length) firstJoinIdx = jm.index;
      joins.push({
        type: jm[1].toUpperCase().startsWith('LEFT') ? 'LEFT' : 'INNER',
        tableRaw: jm[2],
        alias: jm[3] || jm[2],
        leftCol: jm[4],
        rightCol: jm[5],
      });
    }

    const basePart = rest.slice(0, firstJoinIdx).trim();
    const baseTokens = basePart.split(/\s+/);
    const baseTable = findTableName(this.db.tables, baseTokens[0]);
    if (!baseTable) return { ok: false, error: `Tabelle "${baseTokens[0]}" existiert nicht (nutze SHOW TABLES).` };
    const baseAlias = baseTokens[1] && baseTokens[1].toUpperCase() !== 'AS' ? baseTokens[1] : (baseTokens[2] || baseTable);

    const aliases = { [baseAlias.toLowerCase()]: baseTable, [baseTable.toLowerCase()]: baseTable };
    const pipeline = [];

    // Step 1: FROM
    let workingRows = this.db.tables[baseTable].rows.map((r) => {
      const obj = {};
      for (const [k, v] of Object.entries(r)) obj[`${baseTable}.${k}`] = v;
      return obj;
    });
    pipeline.push({
      stage: '1. FROM',
      desc: `Starttabelle ${baseTable} geladen (${workingRows.length} Zeilen).`,
      columns: Object.keys(workingRows[0] || {}),
      rows: structuredClone(workingRows),
    });

    // Step 2: JOINs
    for (const j of joins) {
      const jt = findTableName(this.db.tables, j.tableRaw);
      if (!jt) return { ok: false, error: `JOIN-Tabelle "${j.tableRaw}" existiert nicht.` };
      aliases[j.alias.toLowerCase()] = jt;
      aliases[jt.toLowerCase()] = jt;

      const joinedRows = [];
      let nullPadded = 0;
      for (const lr of workingRows) {
        let matchedAny = false;
        for (const rrRaw of this.db.tables[jt].rows) {
          const rr = {};
          for (const [k, v] of Object.entries(rrRaw)) rr[`${jt}.${k}`] = v;
          const combined = { ...lr, ...rr };
          const lv = resolveField(combined, j.leftCol, aliases);
          const rv = resolveField(combined, j.rightCol, aliases);
          if (lv !== null && lv !== undefined && lv == rv) {
            joinedRows.push(combined);
            matchedAny = true;
          }
        }
        if (!matchedAny && j.type === 'LEFT') {
          const nullRight = {};
          for (const c of this.db.tables[jt].columns) nullRight[`${jt}.${c}`] = null;
          joinedRows.push({ ...lr, ...nullRight });
          nullPadded++;
        }
      }
      workingRows = joinedRows;
      this.eventLog.push(`sql:join:${j.type}:${jt}`);
      pipeline.push({
        stage: `2. ${j.type} JOIN ${jt}`,
        desc:
          j.type === 'LEFT'
            ? `LEFT JOIN mit ${jt}: ${workingRows.length} Zeilen (${nullPadded} Zeile(n) ohne Partner blieben mit NULL erhalten!).`
            : `INNER JOIN mit ${jt}: ${workingRows.length} passende Zeilen-Paare (Zeilen ohne Treffer fallen weg).`,
        columns: Object.keys(workingRows[0] || {}),
        rows: structuredClone(workingRows),
      });
    }

    // Step 3: WHERE
    if (wherePart) {
      const beforeCount = workingRows.length;
      const marked = workingRows.map((r) => ({
        ...r,
        __excluded: !evalCondition(r, wherePart, aliases),
      }));
      workingRows = workingRows.filter((r) => evalCondition(r, wherePart, aliases));
      this.eventLog.push('sql:where');
      pipeline.push({
        stage: '3. WHERE',
        desc: `Filter "${wherePart}": ${workingRows.length} von ${beforeCount} Zeilen behalten (${beforeCount - workingRows.length} ausgegraut).`,
        columns: Object.keys(marked[0] || {}).filter((k) => k !== '__excluded'),
        rows: marked,
      });
    }

    // Step 4 & 5: GROUP BY + HAVING + SELECT projection
    const selectItems = selectPart.split(',').map((s) => s.trim());
    const hasAgg = selectItems.some((s) => /\b(COUNT|SUM|AVG|MIN|MAX)\s*\(/i.test(s));
    let outRows = [];
    let outCols = [];

    if (groupPart || hasAgg) {
      const groupCols = groupPart ? groupPart.split(',').map((g) => g.trim()) : [];
      const groups = new Map();
      for (const r of workingRows) {
        const key = groupCols.length
          ? groupCols.map((gc) => String(resolveField(r, gc, aliases))).join('||')
          : '__ALL__';
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(r);
      }

      if (groupPart) {
        this.eventLog.push('sql:group_by');
        pipeline.push({
          stage: '4. GROUP BY',
          desc: `${workingRows.length} Zeilen in ${groups.size} Gruppen nach "${groupPart}" gebuendelt.`,
          columns: ['Gruppe', 'Zeilenanzahl'],
          rows: Array.from(groups.entries()).map(([k, grp]) => ({ Gruppe: k, Zeilenanzahl: grp.length })),
        });
      }

      const evalGroupItem = (grpRows, expr) => {
        const aggM = expr.match(/^(COUNT|SUM|AVG|MIN|MAX)\s*\(([^)]+)\)$/i);
        if (aggM) return computeAggregate(grpRows, aggM[1], aggM[2], aliases);
        return resolveField(grpRows[0] || {}, expr, aliases);
      };

      const colLabelFor = (it) => {
        const am = it.match(/\s+AS\s+(\w+)$/i);
        if (am) return am[1];
        if (!it.includes('(') && it.includes('.')) return it.split('.').pop();
        return it;
      };

      const projectedGroups = [];
      for (const grpRows of groups.values()) {
        const outObj = {};
        for (const item of selectItems) {
          const asM = item.match(/^([\s\S]+?)\s+AS\s+(\w+)$/i);
          const expr = asM ? asM[1].trim() : item;
          const label = colLabelFor(item);
          outObj[label] = evalGroupItem(grpRows, expr);
          outObj[expr] = outObj[label];
        }
        projectedGroups.push({ outObj, grpRows });
      }

      let filteredGroups = projectedGroups;
      if (havingPart) {
        filteredGroups = projectedGroups.filter(({ outObj, grpRows }) => {
          const havAgg = havingPart.replace(/(COUNT|SUM|AVG|MIN|MAX)\s*\(([^)]+)\)/gi, (_, fn, arg) =>
            String(computeAggregate(grpRows, fn, arg, aliases))
          );
          const numM = havAgg.match(/^([\d.]+)\s*(=|!=|<>|>=|<=|>|<)\s*([\d.]+)$/);
          if (numM) {
            const a = Number(numM[1]);
            const b = Number(numM[3]);
            const op = numM[2];
            if (op === '=') return a === b;
            if (op === '!=' || op === '<>') return a !== b;
            if (op === '>=') return a >= b;
            if (op === '<=') return a <= b;
            if (op === '>') return a > b;
            if (op === '<') return a < b;
          }
          return evalCondition(outObj, havAgg, aliases);
        });
        this.eventLog.push('sql:having');
        pipeline.push({
          stage: '5. HAVING',
          desc: `Gruppenfilter "${havingPart}": ${filteredGroups.length} von ${projectedGroups.length} Gruppen behalten.`,
          columns: selectItems.map(colLabelFor),
          rows: filteredGroups.map((g) => g.outObj),
        });
      }

      outCols = selectItems.map(colLabelFor);
      outRows = filteredGroups.map(({ outObj }) => {
        const clean = {};
        for (const c of outCols) clean[c] = outObj[c];
        return clean;
      });
    } else {
      // Standard row projection
      const colLabelFor = (it) => {
        const am = it.match(/\s+AS\s+(\w+)$/i);
        if (am) return am[1];
        if (!it.includes('(') && it.includes('.')) return it.split('.').pop();
        return it;
      };
      if (selectPart === '*') {
        outCols = Object.keys(workingRows[0] || {}).map((k) =>
          joins.length === 0 ? k.split('.').pop() : k
        );
        outRows = workingRows.map((r) => {
          const clean = {};
          for (const [k, v] of Object.entries(r)) {
            clean[joins.length === 0 ? k.split('.').pop() : k] = v;
          }
          return clean;
        });
      } else {
        outCols = selectItems.map(colLabelFor);
        outRows = workingRows.map((r) => {
          const clean = {};
          selectItems.forEach((it, idx) => {
            const am = it.match(/^([\s\S]+?)\s+AS\s+(\w+)$/i);
            const expr = am ? am[1].trim() : it;
            clean[outCols[idx]] = resolveField(r, expr, aliases);
          });
          return clean;
        });
      }
    }

    pipeline.push({
      stage: '6. SELECT',
      desc: `Spalten ausgewaehlt: ${outCols.join(', ')} (${outRows.length} Zeilen).`,
      columns: outCols,
      rows: structuredClone(outRows),
    });

    // Step 7: ORDER BY
    if (orderPart) {
      const ordTokens = orderPart.split(/\s+/);
      const ordCol = ordTokens[0];
      const desc = /^DESC$/i.test(ordTokens[1] || '');
      outRows.sort((a, b) => {
        const va = resolveField(a, ordCol, aliases);
        const vb = resolveField(b, ordCol, aliases);
        if (va == null && vb == null) return 0;
        if (va == null) return 1;
        if (vb == null) return -1;
        const cmp = typeof va === 'number' && typeof vb === 'number'
          ? va - vb
          : String(va).localeCompare(String(vb));
        return desc ? -cmp : cmp;
      });
      this.eventLog.push('sql:order_by');
      pipeline.push({
        stage: '7. ORDER BY',
        desc: `Sortiert nach ${ordCol} ${desc ? 'DESC (absteigend)' : 'ASC (aufsteigend)'}.`,
        columns: outCols,
        rows: structuredClone(outRows),
      });
    }

    // Step 8: LIMIT
    if (limitVal !== null) {
      outRows = outRows.slice(0, limitVal);
      this.eventLog.push('sql:limit');
      pipeline.push({
        stage: '8. LIMIT',
        desc: `Auf die ersten ${limitVal} Zeile(n) begrenzt.`,
        columns: outCols,
        rows: structuredClone(outRows),
      });
    }

    this.lastPipeline = pipeline;
    this.lastResult = { columns: outCols, rows: outRows };
    this.eventLog.push(`sql:select:${baseTable}:rows=${outRows.length}`);
    return {
      ok: true,
      columns: outCols,
      rows: outRows,
      pipeline,
      message: `${outRows.length} Ergebniszeile(n) in ${pipeline.length} Pipeline-Schritten berechnet.`,
    };
  }
}
