/**
 * Mode 2: 1D Arrays/Lists + Methods, Binary/Linear Search, 2D Cinema Matrix,
 * plus IHK Data Structures: Stack (LIFO), Queue (FIFO), HashMap/Dictionary & Binary Search Tree (BST).
 */

function parseStrictNum(raw) {
  if (raw === null || raw === undefined) return NaN;
  const s = String(raw).trim();
  if (s === '') return NaN;
  return Number(s);
}

export class ArrayPlayground {
  constructor() {
    this.reset();
  }

  reset() {
    this.list = [12, 5, 23, 8, 17];
    this.lastAction = 'Start-Liste mit 5 Schließfächern (Index 0 bis 4).';
    this.lastCode = {
      pseudo: 'liste ← [12, 5, 23, 8, 17]',
      python: 'liste = [12, 5, 23, 8, 17]',
      js: 'const liste = [12, 5, 23, 8, 17];',
      java: 'List<Integer> liste = new ArrayList<>(List.of(12, 5, 23, 8, 17));',
      csharp: 'var liste = new List<int> { 12, 5, 23, 8, 17 };',
    };
    this.lastHighlightIdx = -1;
    this.lastResult = null;
    this.lastError = '';
    this.opsUsed = new Set();

    // 2D Cinema Seat Matrix (0 = frei, 1 = besetzt)
    this.matrix = [
      [1, 1, 1, 1],
      [1, 0, 1, 0],
      [0, 1, 1, 1],
    ];

    // Extra IHK Data Structures
    this.stack = ['Teller 1', 'Teller 2'];
    this.queue = ['Mia', 'Ben'];
    this.hashMap = new Map([
      ['42', 'Rote Jacke'],
      ['07', 'Blauer Rucksack'],
    ]);
    this.bstRoot = null;
    for (const v of [50, 30, 70, 20, 40, 60, 80]) this.bstInsert(v);
    this.bstHighlight = [];
    this.bstFound = null;
  }

  push(val) {
    const num = parseStrictNum(val);
    if (Number.isNaN(num)) {
      this.lastError = 'Bitte eine gültige Zahl eingeben (Feld darf nicht leer sein).';
      return { ok: false, msg: this.lastError };
    }
    this.list.push(num);
    this.lastHighlightIdx = this.list.length - 1;
    this.lastError = '';
    this.lastResult = this.list.length;
    this.opsUsed.add('push');
    this.lastAction = `➕ Hinten angehängt: ${num} liegt jetzt in Fach [${this.lastHighlightIdx}]. Neue Länge: ${this.list.length}.`;
    this.lastCode = {
      pseudo: `liste.hinzufuegen(${num})`,
      python: `liste.append(${num})`,
      js: `liste.push(${num});`,
      java: `liste.add(${num});`,
      csharp: `liste.Add(${num});`,
    };
    return { ok: true };
  }

  pop() {
    if (this.list.length === 0) {
      this.lastError = 'Liste ist schon leer – es gibt kein letztes Fach zum Herausnehmen!';
      return { ok: false, msg: this.lastError };
    }
    const removed = this.list.pop();
    this.lastHighlightIdx = this.list.length - 1;
    this.lastError = '';
    this.lastResult = removed;
    this.opsUsed.add('pop');
    this.lastAction = `➖ Letztes Fach entfernt: ${removed} wurde herausgenommen. Neue Länge: ${this.list.length}.`;
    this.lastCode = {
      pseudo: 'wert ← liste.entferneLetztes()',
      python: 'wert = liste.pop()',
      js: 'const wert = liste.pop();',
      java: 'int wert = liste.remove(liste.size() - 1);',
      csharp: 'int wert = liste[^1]; liste.RemoveAt(liste.Count - 1);',
    };
    return { ok: true, removed };
  }

  insert(idx, val) {
    const i = parseStrictNum(idx);
    const num = parseStrictNum(val);
    if (!Number.isInteger(i) || i < 0 || i > this.list.length || Number.isNaN(num)) {
      this.lastError = `Index-Out-of-Bounds! Einfügen geht nur mit gültiger Zahl bei Index 0 bis ${this.list.length}.`;
      return { ok: false, msg: this.lastError };
    }
    this.list.splice(i, 0, num);
    this.lastHighlightIdx = i;
    this.lastError = '';
    this.lastResult = this.list.length;
    this.opsUsed.add('insert');
    this.lastAction = `📥 Eingefügt an Fach [${i}]: Alle Elemente rechts davon sind automatisch 1 Fach weiter gerückt!`;
    this.lastCode = {
      pseudo: `liste.einfuegen(${i}, ${num})`,
      python: `liste.insert(${i}, ${num})`,
      js: `liste.splice(${i}, 0, ${num});`,
      java: `liste.add(${i}, ${num});`,
      csharp: `liste.Insert(${i}, ${num});`,
    };
    return { ok: true };
  }

  removeAt(idx) {
    const i = parseStrictNum(idx);
    if (!Number.isInteger(i) || i < 0 || i >= this.list.length) {
      this.lastError = `🚫 Index-Out-of-Bounds! Fach [${idx}] gibt es nicht (gültig: 0..${this.list.length - 1}).`;
      return { ok: false, msg: this.lastError };
    }
    const [rem] = this.list.splice(i, 1);
    this.lastHighlightIdx = Math.min(i, this.list.length - 1);
    this.lastError = '';
    this.lastResult = rem;
    this.opsUsed.add('remove');
    this.lastAction = `🗑️ Fach [${i}] (${rem}) gelöscht: Alle Fächer rechts davon rücken 1 Platz nach links auf!`;
    this.lastCode = {
      pseudo: `liste.entfernen(${i})`,
      python: `liste.pop(${i})`,
      js: `liste.splice(${i}, 1);`,
      java: `liste.remove(${i});`,
      csharp: `liste.RemoveAt(${i});`,
    };
    return { ok: true, removed: rem };
  }

  indexOf(val) {
    const num = parseStrictNum(val);
    if (Number.isNaN(num)) {
      this.lastError = 'Bitte eine Zahl zum Suchen eingeben.';
      return { ok: false, index: -1 };
    }
    const idx = this.list.indexOf(num);
    this.lastHighlightIdx = idx;
    this.lastError = '';
    this.lastResult = idx;
    this.opsUsed.add('indexOf');
    this.lastAction =
      idx >= 0
        ? `🔍 Gefunden! Die Zahl ${num} liegt in Fach [${idx}].`
        : `🔍 Nicht gefunden → Rückgabewert ist -1 (das IHK-Zeichen für „nicht enthalten“).`;
    this.lastCode = {
      pseudo: `pos ← liste.sucheIndex(${num})`,
      python: `pos = liste.index(${num}) if ${num} in liste else -1`,
      js: `const pos = liste.indexOf(${num});`,
      java: `int pos = liste.indexOf(${num});`,
      csharp: `int pos = liste.IndexOf(${num});`,
    };
    return { ok: true, index: idx };
  }

  slice(start = 1, end = 3) {
    const res = this.list.slice(start, end);
    this.lastHighlightIdx = -1;
    this.lastError = '';
    this.lastResult = res;
    this.opsUsed.add('slice');
    this.lastAction = `✂️ Teilliste [${start}..${end - 1}]: ${JSON.stringify(res)} (Original-Liste bleibt unverändert!).`;
    this.lastCode = {
      pseudo: `teil ← liste.ausschnitt(${start}, ${end})`,
      python: `teil = liste[${start}:${end}]`,
      js: `const teil = liste.slice(${start}, ${end});`,
      java: `var teil = liste.subList(${start}, ${end});`,
      csharp: `var teil = liste.GetRange(${start}, ${Math.max(0, end - start)});`,
    };
    return { ok: true, result: res };
  }

  filterGreater(threshold = 10) {
    const t = Number(threshold);
    const res = this.list.filter((x) => x > t);
    this.lastHighlightIdx = -1;
    this.lastError = '';
    this.lastResult = res;
    this.opsUsed.add('filter');
    this.lastAction = `🎯 Filter (> ${t}): Nur die passenden Zahlen kommen durch das Sieb → ${JSON.stringify(res)}.`;
    this.lastCode = {
      pseudo: `gefiltert ← FILTER(liste, x > ${t})`,
      python: `gefiltert = [x for x in liste if x > ${t}]`,
      js: `const gefiltert = liste.filter(x => x > ${t});`,
      java: `var gefiltert = liste.stream().filter(x -> x > ${t}).toList();`,
      csharp: `var gefiltert = liste.Where(x => x > ${t}).ToList();`,
    };
    return { ok: true, result: res };
  }

  mapDouble() {
    const res = this.list.map((x) => x * 2);
    this.lastHighlightIdx = -1;
    this.lastError = '';
    this.lastResult = res;
    this.opsUsed.add('map');
    this.lastAction = `✨ Map (× 2): Jede Zahl wird durch die Verwandlungs-Maschine geschickt → ${JSON.stringify(res)}.`;
    this.lastCode = {
      pseudo: 'verdoppelt ← MAP(liste, x * 2)',
      python: 'verdoppelt = [x * 2 for x in liste]',
      js: 'const verdoppelt = liste.map(x => x * 2);',
      java: 'var verdoppelt = liste.stream().map(x -> x * 2).toList();',
      csharp: 'var verdoppelt = liste.Select(x => x * 2).ToList();',
    };
    return { ok: true, result: res };
  }

  stats() {
    if (this.list.length === 0) return { ok: false, msg: 'Liste ist leer.' };
    const min = Math.min(...this.list);
    const max = Math.max(...this.list);
    const sum = this.list.reduce((a, b) => a + b, 0);
    const avg = Number((sum / this.list.length).toFixed(2));
    this.lastError = '';
    this.lastResult = { min, max, sum, avg };
    this.opsUsed.add('stats');
    this.lastAction = `📊 Auswertung: Min = ${min} · Max = ${max} · Summe = ${sum} · Durchschnitt = ${avg}`;
    return { ok: true, min, max, sum, avg };
  }

  // Stack (LIFO)
  stackPush(item) {
    this.stack.push(String(item || `Teller ${this.stack.length + 1}`));
    this.opsUsed.add('stack');
    return this.stack;
  }
  stackPop() {
    this.opsUsed.add('stack');
    return this.stack.pop() ?? null;
  }

  // Queue (FIFO)
  queueEnqueue(item) {
    this.queue.push(String(item || `Kind ${this.queue.length + 1}`));
    this.opsUsed.add('queue');
    return this.queue;
  }
  queueDequeue() {
    this.opsUsed.add('queue');
    return this.queue.shift() ?? null;
  }

  // HashMap / Dictionary
  mapPut(k, v) {
    if (!k) return;
    this.hashMap.set(String(k), String(v || 'Gegenstand'));
    this.opsUsed.add('hashmap');
  }
  mapGet(k) {
    this.opsUsed.add('hashmap');
    return this.hashMap.has(String(k)) ? this.hashMap.get(String(k)) : null;
  }

  // Binary Search Tree (BST)
  bstInsert(val) {
    const num = Number(val);
    if (Number.isNaN(num)) return [];
    const path = [];
    const ins = (node) => {
      if (!node) return { val: num, left: null, right: null };
      path.push(node.val);
      if (num < node.val) node.left = ins(node.left);
      else if (num > node.val) node.right = ins(node.right);
      return node;
    };
    this.bstRoot = ins(this.bstRoot);
    this.bstHighlight = [...path, num];
    this.bstFound = num;
    this.opsUsed.add('bst');
    return this.bstHighlight;
  }

  bstSearch(val) {
    const num = Number(val);
    const path = [];
    let cur = this.bstRoot;
    let found = false;
    while (cur) {
      path.push(cur.val);
      if (num === cur.val) { found = true; break; }
      cur = num < cur.val ? cur.left : cur.right;
    }
    this.bstHighlight = path;
    this.bstFound = found ? num : null;
    this.opsUsed.add('bst');
    return { found, path };
  }

  bstInOrder() {
    const out = [];
    const walk = (n) => {
      if (!n) return;
      walk(n.left);
      out.push(n.val);
      walk(n.right);
    };
    walk(this.bstRoot);
    return out;
  }
}

export function buildBinarySearchSteps(sortedArr = [3, 8, 12, 17, 23, 31, 45, 58, 72], target = 45) {
  const arr = [...sortedArr].sort((a, b) => a - b);
  const steps = [];
  let links = 0;
  let rechts = arr.length - 1;
  let checks = 0;

  const snap = (stmtId, eli10, mitte = -1, foundIdx = -1) => {
    steps.push({
      nr: steps.length,
      template: 'binary_search',
      stmtId,
      eli10,
      arr: [...arr],
      target,
      links,
      rechts,
      mitte,
      foundIdx,
      checks,
      traceCols: ['links', 'mitte', 'rechts', 'arr[mitte]', 'Prüfungen'],
      traceRow: {
        links,
        mitte: mitte >= 0 ? mitte : '–',
        rechts,
        'arr[mitte]': mitte >= 0 ? arr[mitte] : '–',
        Prüfungen: checks,
      },
    });
  };

  snap('bs_init', `📖 Halbier-Trick (Binäre Suche) nach ${target}: Die Liste ist sortiert! Suchbereich ist Fach 0 bis ${rechts}.`);

  while (links <= rechts) {
    snap('bs_loop', `🔁 links (${links}) <= rechts (${rechts}) → es gibt noch Fächer zum Durchsuchen!`);
    const mitte = Math.floor((links + rechts) / 2);
    checks++;
    snap('bs_mid', `✂️ Wir schlagen genau in der Mitte auf: mitte = (${links} + ${rechts}) ÷ 2 = ${mitte} (Wert: ${arr[mitte]}).`, mitte);
    snap('bs_cmp', `❓ Vergleich #${checks}: Ist arr[${mitte}] (${arr[mitte]}) gleich ${target}?`, mitte);
    if (arr[mitte] === target) {
      snap('bs_found', `🎉 Volltreffer in nur ${checks} Schritten! ${target} steht an Index ${mitte}. (Lineare Suche hätte ${mitte + 1} Schritte gebraucht!)`, mitte, mitte);
      return steps;
    }
    if (arr[mitte] < target) {
      const oldL = links;
      links = mitte + 1;
      snap('bs_shift', `➡️ ${arr[mitte]} ist zu klein! Die ganze linke Hälfte (${oldL}..${mitte}) werfen wir weg → neues links = ${links}.`, mitte);
    } else {
      const oldR = rechts;
      rechts = mitte - 1;
      snap('bs_shift', `⬅️ ${arr[mitte]} ist zu groß! Die ganze rechte Hälfte (${mitte}..${oldR}) werfen wir weg → neues rechts = ${rechts}.`, mitte);
    }
  }

  snap('bs_miss', `❌ links (${links}) > rechts (${rechts}): ${target} ist nicht in der Liste → Rückgabe -1.`);
  return steps;
}

export function buildMatrix2DSteps(matrix) {
  const saal = matrix.map((r) => [...r]);
  const steps = [];
  const snap = (stmtId, eli10, r = -1, s = -1, found = null) => {
    steps.push({
      nr: steps.length,
      template: 'matrix_2d',
      stmtId,
      eli10,
      matrix: saal.map((row) => [...row]),
      r,
      s,
      found,
      traceCols: ['Reihe r', 'Platz s', 'saal[r][s]', 'Status'],
      traceRow: {
        'Reihe r': r >= 0 ? r : '–',
        'Platz s': s >= 0 ? s : '–',
        'saal[r][s]': r >= 0 && s >= 0 ? saal[r][s] : '–',
        Status: found ? `Frei bei (${found[0]},${found[1]})!` : r >= 0 && s >= 0 ? (saal[r][s] === 0 ? 'FREI' : 'besetzt') : 'Start',
      },
    });
  };

  snap('m_start', `🎬 Kinosaal (${saal.length} Reihen × ${saal[0].length} Plätze): Wir suchen den allerersten freien Platz (0 = frei, 1 = besetzt).`);
  for (let r = 0; r < saal.length; r++) {
    snap('m_row', `⬇️ Äußere Schleife: Wir betreten Reihe r = ${r}.`, r, -1);
    for (let s = 0; s < saal[r].length; s++) {
      snap('m_col', `➡️ Innere Schleife: Wir schauen in Reihe ${r} auf Platz s = ${s}.`, r, s);
      snap('m_check', `❓ Prüfe saal[${r}][${s}] == 0 → Wert ist ${saal[r][s]}.`, r, s);
      if (saal[r][s] === 0) {
        snap('m_found', `🎉 Erster freier Sitz gefunden! Reihe ${r}, Platz ${s} → Rückgabe (${r}, ${s}).`, r, s, [r, s]);
        return steps;
      }
      snap('m_skip', `🪑 Platz (${r}, ${s}) ist besetzt (1) → weiter zum nächsten Stuhl.`, r, s);
    }
  }
  snap('m_none', '😕 Der ganze Kinosaal ist voll! Rückgabe (-1, -1).');
  return steps;
}
