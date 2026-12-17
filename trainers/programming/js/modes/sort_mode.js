/**
 * Mode 3: Sorting Lab (Primary Focus: Bubblesort with 3-step temp Triangle Swap & early-exit flag,
 * plus Selection Sort & Insertion Sort for direct comparison).
 */

export function buildBubblesortSteps(inputArr = [5, 2, 8, 1, 4], { optimized = true } = {}) {
  const a = inputArr.map(Number);
  const n = a.length;
  const steps = [];
  let comparisons = 0;
  let swaps = 0;
  let earlyExit = false;

  const snap = (stmtId, eli10, meta = {}) => {
    steps.push({
      nr: steps.length,
      template: 'bubblesort',
      algo: optimized ? 'bubblesort_opt' : 'bubblesort_basic',
      stmtId,
      eli10,
      arr: [...a],
      i: meta.i ?? '–',
      j: meta.j ?? '–',
      comparePair: meta.comparePair || [],
      swapPair: meta.swapPair || [],
      sortedFrom: meta.sortedFrom ?? n,
      tempVal: meta.tempVal !== undefined ? meta.tempVal : null,
      getauscht: meta.getauscht ?? false,
      comparisons,
      swaps,
      earlyExit,
      traceCols: ['i (Runde)', 'j', 'temp (Glas)', 'getauscht', 'Array a'],
      traceRow: {
        'i (Runde)': meta.i ?? '–',
        j: meta.j ?? '–',
        'temp (Glas)': meta.tempVal !== undefined && meta.tempVal !== null ? meta.tempVal : 'leer',
        getauscht: meta.getauscht ? 'WAHR' : 'FALSCH',
        'Array a': `[${a.join(', ')}]`,
      },
    });
  };

  snap(
    'bsort_init',
    `🫧 Start Bubblesort mit [${a.join(', ')}] (${n} Zahlen). Große Zahlen blubbern Schritt für Schritt nach rechts!`,
    { sortedFrom: n }
  );

  for (let i = 0; i < n - 1; i++) {
    const sortedFrom = n - i;
    snap('bsort_outer', `🔄 Runde i = ${i}: Wir suchen die nächste größte Blase für den rechten Rand (bis Index ${n - 2 - i}).`, { i, sortedFrom, getauscht: false });
    let getauscht = false;
    snap('bsort_flag_reset', `🚩 Feierabend-Flag zurücksetzen: getauscht ← FALSCH (noch kein Tausch in Runde ${i}).`, { i, sortedFrom, getauscht });

    for (let j = 0; j < n - 1 - i; j++) {
      snap('bsort_inner', `👀 Nachbarn anschauen: Fach j = ${j} (${a[j]}) und Fach j+1 = ${j + 1} (${a[j + 1]}).`, {
        i, j, comparePair: [j, j + 1], sortedFrom, getauscht,
      });
      comparisons++;
      const needSwap = a[j] > a[j + 1];
      snap(
        'bsort_cmp',
        `⚖️ Vergleich #${comparisons}: Ist ${a[j]} > ${a[j + 1]}? ${needSwap ? 'JA! Links ist größer → wir müssen mit dem leeren Glas „temp“ tauschen!' : 'NEIN! Reihenfolge stimmt schon.'}`,
        { i, j, comparePair: [j, j + 1], sortedFrom, getauscht }
      );

      if (needSwap) {
        // 3 explicit steps of the Triangle Swap (Cola & Fanta glasses!)
        const temp = a[j];
        snap(
          'bsort_t1',
          `🥤 Dreieckstausch 1/3: temp ← a[${j}] (${temp}). Wir gießen Glas 1 sicher ins leere Hilfsglas „temp“!`,
          { i, j, swapPair: [j, j + 1], tempVal: temp, sortedFrom, getauscht }
        );
        a[j] = a[j + 1];
        snap(
          'bsort_t2',
          `🥤 Dreieckstausch 2/3: a[${j}] ← a[${j + 1}] (${a[j]}). Jetzt kopieren wir den rechten Wert nach links.`,
          { i, j, swapPair: [j, j + 1], tempVal: temp, sortedFrom, getauscht }
        );
        a[j + 1] = temp;
        getauscht = true;
        swaps++;
        snap(
          'bsort_t3',
          `🥤 Dreieckstausch 3/3: a[${j + 1}] ← temp (${temp}) & getauscht ← WAHR! Tausch #${swaps} fertig, keine Zahl ging verloren!`,
          { i, j, swapPair: [j, j + 1], tempVal: null, sortedFrom, getauscht }
        );
      } else {
        snap('bsort_noswap', `👍 Kein Tausch nötig: ${a[j]} <= ${a[j + 1]}. Weiter zum nächsten Nachbar-Paar!`, {
          i, j, comparePair: [j, j + 1], sortedFrom, getauscht,
        });
      }
    }

    if (optimized && !getauscht) {
      earlyExit = true;
      snap(
        'bsort_early',
        `⚡ FEIERABEND-FLAG! In der ganzen Runde ${i} wurde kein einziges Mal getauscht → Array ist schon fertig sortiert! (Best Case O(n) mit nur ${comparisons} Vergleichen!)`,
        { i, sortedFrom: 0, getauscht: false }
      );
      break;
    } else if (optimized) {
      snap(
        'bsort_early',
        `📌 Runde ${i} fertig: getauscht war WAHR, also machen wir noch weiter. Fach [${n - 1 - i}] (${a[n - 1 - i]}) sitzt jetzt bombenfest!`,
        { i, sortedFrom: n - 1 - i, getauscht }
      );
    }
  }

  snap(
    'bsort_done',
    `🎉 Fertig sortiert: [${a.join(', ')}] · ${comparisons} Vergleiche · ${swaps} Tausche (${earlyExit ? 'mit Frühabbruch!' : 'alle Runden durchlaufen'}).`,
    { sortedFrom: 0, getauscht: false }
  );

  return steps;
}

export function buildSelectionSortSteps(inputArr = [5, 2, 8, 1, 4]) {
  const a = inputArr.map(Number);
  const n = a.length;
  const steps = [];
  let comparisons = 0;
  let swaps = 0;

  const snap = (stmtId, eli10, meta = {}) => {
    steps.push({
      nr: steps.length,
      template: 'selection_sort',
      algo: 'selection_sort',
      stmtId,
      eli10,
      arr: [...a],
      i: meta.i ?? '–',
      j: meta.j ?? '–',
      comparePair: meta.comparePair || [],
      swapPair: meta.swapPair || [],
      sortedFrom: n,
      sortedUntil: meta.sortedUntil ?? 0,
      tempVal: meta.tempVal ?? null,
      getauscht: false,
      comparisons,
      swaps,
      earlyExit: false,
      traceCols: ['i', 'minIdx', 'j', 'Vergleiche', 'Array a'],
      traceRow: {
        i: meta.i ?? '–',
        minIdx: meta.minIdx ?? '–',
        j: meta.j ?? '–',
        Vergleiche: comparisons,
        'Array a': `[${a.join(', ')}]`,
      },
    });
  };

  snap('sel_init', `🃏 Selection Sort (Kleinste Karte nach vorne holen) mit [${a.join(', ')}].`);
  for (let i = 0; i < n - 1; i++) {
    let minIdx = i;
    snap('sel_min', `🎯 Runde i = ${i}: Starte Minimum-Suche bei minIdx = ${i} (Wert ${a[i]}).`, { i, minIdx, sortedUntil: i });
    for (let j = i + 1; j < n; j++) {
      comparisons++;
      snap('sel_cmp', `🔍 Vergleiche a[${j}] (${a[j]}) mit aktuellem Minimum a[${minIdx}] (${a[minIdx]}).`, {
        i, j, minIdx, comparePair: [minIdx, j], sortedUntil: i,
      });
      if (a[j] < a[minIdx]) minIdx = j;
    }
    if (minIdx !== i) {
      const temp = a[i];
      a[i] = a[minIdx];
      a[minIdx] = temp;
      swaps++;
      snap('sel_swap', `🔁 Kleinste Zahl (${a[i]}) per Dreieckstausch auf Platz [${i}] gesetzt!`, {
        i, minIdx, swapPair: [i, minIdx], tempVal: temp, sortedUntil: i + 1,
      });
    }
  }
  snap('sel_done', `🎉 Selection Sort fertig: [${a.join(', ')}] · ${comparisons} Vergleiche · nur ${swaps} Tausche (immer O(n²) Vergleiche)!`, {
    sortedUntil: n,
  });
  return steps;
}

export function buildInsertionSortSteps(inputArr = [5, 2, 8, 1, 4]) {
  const a = inputArr.map(Number);
  const n = a.length;
  const steps = [];
  let comparisons = 0;
  let swaps = 0;

  const snap = (stmtId, eli10, meta = {}) => {
    steps.push({
      nr: steps.length,
      template: 'insertion_sort',
      algo: 'insertion_sort',
      stmtId,
      eli10,
      arr: [...a],
      i: meta.i ?? '–',
      j: meta.j ?? '–',
      comparePair: meta.comparePair || [],
      swapPair: meta.swapPair || [],
      sortedFrom: n,
      sortedUntil: meta.sortedUntil ?? 1,
      tempVal: meta.key ?? null,
      getauscht: false,
      comparisons,
      swaps,
      earlyExit: false,
      traceCols: ['i', 'key (Handkarte)', 'j', 'Vergleiche', 'Array a'],
      traceRow: {
        i: meta.i ?? '–',
        'key (Handkarte)': meta.key ?? '–',
        j: meta.j ?? '–',
        Vergleiche: comparisons,
        'Array a': `[${a.join(', ')}]`,
      },
    });
  };

  snap('ins_init', `🃏 Insertion Sort (wie Spielkarten auf der Hand einsortieren) mit [${a.join(', ')}].`);
  for (let i = 1; i < n; i++) {
    const key = a[i];
    let j = i - 1;
    snap('ins_pick', `✋ Nächste Spielkarte aufnehmen: key = ${key} aus Fach [${i}].`, { i, j, key, sortedUntil: i });
    while (j >= 0 && a[j] > key) {
      comparisons++;
      a[j + 1] = a[j];
      swaps++;
      snap('ins_move', `➡️ ${a[j]} ist größer als ${key} → schiebe ${a[j]} 1 Platz nach rechts.`, {
        i, j, key, swapPair: [j, j + 1], sortedUntil: i,
      });
      j--;
    }
    if (j >= 0) comparisons++;
    a[j + 1] = key;
    snap('ins_place', `📥 Stecke Handkarte ${key} in die freie Lücke [${j + 1}]!`, { i, j: j + 1, key, sortedUntil: i + 1 });
  }
  snap('ins_done', `🎉 Insertion Sort fertig: [${a.join(', ')}] · ${comparisons} Vergleiche · ${swaps} Verschiebungen!`, {
    sortedUntil: n,
  });
  return steps;
}
