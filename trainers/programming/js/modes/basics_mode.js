/**
 * Mode 1: Fundamentals, Functions, Call-Stack, Call-by-Value vs. Reference & Recursion.
 * Generates deterministic step snapshots with ELI10 explanations & trace table rows.
 */

export function buildShippingSteps(warenkorb = 50) {
  const w = Number(warenkorb);
  const steps = [];
  const push = (stmtId, eli10, vars, ret = null) => {
    steps.push({
      nr: steps.length,
      template: 'shipping',
      stmtId,
      eli10,
      frames: [{ name: 'berechneGesamt', vars: { ...vars }, returnVal: ret }],
      heap: [],
      traceCols: ['warenkorb', 'versand', 'rest', 'gesamt'],
      traceRow: {
        warenkorb: vars.warenkorb,
        versand: vars.versand ?? '–',
        rest: vars.rest ?? '–',
        gesamt: ret ?? '–',
      },
    });
  };

  push('start', `🛒 Wir starten unsere Kassen-Funktion mit warenkorb = ${w} € (in der Schublade „warenkorb“).`, { warenkorb: w });
  push('init', '📦 Zuerst legen wir als Standard 5 € in die Schublade „versand“.', { warenkorb: w, versand: 5 });
  push('cond', `❓ Frage-Raute (IF): Ist ${w} >= 50? ${w >= 50 ? 'JA! Ab 50 € gibt es Gratis-Versand.' : 'NEIN! Unter 50 € kostet der Versand 5 €.'}`, { warenkorb: w, versand: 5 });

  const versand = w >= 50 ? 0 : 5;
  if (w >= 50) {
    push('free', '🎉 Volltreffer (Grenzfall >= 50)! „versand“ wird auf 0 € gesetzt.', { warenkorb: w, versand: 0 });
  } else {
    push('paid', '💶 Leider unter 50 €: „versand“ bleibt bei 5 €.', { warenkorb: w, versand: 5 });
  }

  const rest = w % 2;
  push('mod', `🍬 Gummibärchen-Rest (Modulo %): ${w} % 2 = ${rest} → ${rest === 0 ? 'gerade Zahl!' : 'ungerade Zahl (1 bleibt übrig)!'}`, { warenkorb: w, versand, rest });
  const gesamt = w + versand;
  push('ret', `🧃 Saftpresse fertig (return): warenkorb (${w}) + versand (${versand}) = ${gesamt} € werden zurückgegeben!`, { warenkorb: w, versand, rest }, gesamt);

  return steps;
}

export function buildValueVsRefSteps() {
  const steps = [];
  const add = (stmtId, eli10, frames, heapArr, traceRow) => {
    steps.push({
      nr: steps.length,
      template: 'value_vs_ref',
      stmtId,
      eli10,
      frames: structuredClone(frames),
      heap: [{ id: '#A1', label: 'Array im Speicher (Heap)', items: [...heapArr] }],
      traceCols: ['main.zahl', 'main.neu', 'fn.zahlKopie', 'Heap #A1 (liste)'],
      traceRow,
    });
  };

  add(
    'main_init',
    '📦 Im Hauptprogramm legen wir die Zahl 10 in eine Schublade und die Liste [1, 2] ins Speicher-Zimmer #A1.',
    [{ name: 'main()', vars: { zahl: 10, liste: '🔑 → #A1', neu: '–' } }],
    [1, 2],
    { 'main.zahl': 10, 'main.neu': '–', 'fn.zahlKopie': '–', 'Heap #A1 (liste)': '[1, 2]' }
  );

  add(
    'call_fn',
    '📞 Aufruf aendere(zahl, liste): „zahlKopie“ bekommt eine FOTOKOPIE (10), aber „listeRef“ bekommt den ZIMMERSCHLÜSSEL 🔑 → #A1!',
    [
      { name: 'main()', vars: { zahl: 10, liste: '🔑 → #A1', neu: 'wartet…' } },
      { name: 'aendere()', vars: { zahlKopie: 10, listeRef: '🔑 → #A1' } },
    ],
    [1, 2],
    { 'main.zahl': 10, 'main.neu': '…', 'fn.zahlKopie': 10, 'Heap #A1 (liste)': '[1, 2]' }
  );

  add(
    'fn_val',
    '✏️ Call-by-Value: Wir ändern zahlKopie auf 15. Weil es nur eine Fotokopie war, bleibt main.zahl draußen auf 10!',
    [
      { name: 'main()', vars: { zahl: 10, liste: '🔑 → #A1', neu: 'wartet…' } },
      { name: 'aendere()', vars: { zahlKopie: 15, listeRef: '🔑 → #A1' } },
    ],
    [1, 2],
    { 'main.zahl': 10, 'main.neu': '…', 'fn.zahlKopie': 15, 'Heap #A1 (liste)': '[1, 2]' }
  );

  add(
    'fn_ref',
    '🔑 Call-by-Reference: listeRef.push(99) geht ins gemeinsame Zimmer #A1 und stellt die 99 hinein → auch main.liste sieht sofort [1, 2, 99]!',
    [
      { name: 'main()', vars: { zahl: 10, liste: '🔑 → #A1', neu: 'wartet…' } },
      { name: 'aendere()', vars: { zahlKopie: 15, listeRef: '🔑 → #A1' } },
    ],
    [1, 2, 99],
    { 'main.zahl': 10, 'main.neu': '…', 'fn.zahlKopie': 15, 'Heap #A1 (liste)': '[1, 2, 99]' }
  );

  add(
    'fn_ret',
    '🧃 return zahlKopie schickt die 15 aus der Saftpresse zurück an main(). Der Funktions-Karton wird geschlossen.',
    [
      { name: 'main()', vars: { zahl: 10, liste: '🔑 → #A1', neu: '← 15' } },
      { name: 'aendere()', vars: { zahlKopie: 15, listeRef: '🔑 → #A1' }, returnVal: 15 },
    ],
    [1, 2, 99],
    { 'main.zahl': 10, 'main.neu': 15, 'fn.zahlKopie': 15, 'Heap #A1 (liste)': '[1, 2, 99]' }
  );

  add(
    'after',
    '✅ Merksatz für die IHK: main.zahl ist noch 10 (Fotokopie), main.neu ist 15 (return), und liste ist [1, 2, 99] (Zimmerschlüssel)!',
    [{ name: 'main()', vars: { zahl: 10, neu: 15, liste: '🔑 → #A1' } }],
    [1, 2, 99],
    { 'main.zahl': 10, 'main.neu': 15, 'fn.zahlKopie': '(weg)', 'Heap #A1 (liste)': '[1, 2, 99]' }
  );

  return steps;
}

export function buildRecursionSteps(startN = 4) {
  const nMax = Math.max(1, Math.min(6, Math.round(Number(startN) || 4)));
  const steps = [];
  const stack = [];

  const snap = (stmtId, eli10, curN, retVal = '–') => {
    steps.push({
      nr: steps.length,
      template: 'recursion',
      stmtId,
      eli10,
      frames: structuredClone(stack),
      heap: [],
      traceCols: ['Tiefe', 'n', 'sub', 'return'],
      traceRow: {
        Tiefe: stack.length,
        n: curN,
        sub: stack.length > 0 ? stack[stack.length - 1].vars.sub ?? '–' : '–',
        return: retVal,
      },
    });
  };

  function run(n) {
    stack.push({ name: `fakultaet(${n})`, vars: { n, sub: '–' } });
    snap('rec_enter', `🪆 Wir öffnen Matroschka-Puppe Nr. ${n}: fakultaet(${n}).`, n);
    snap('rec_base_check', `❓ Stopp-Regel prüfen: Ist n (${n}) <= 1? ${n <= 1 ? 'JA! Kleinste Puppe erreicht!' : 'NEIN → noch eine kleinere Puppe öffnen!'}`, n);

    if (n <= 1) {
      stack[stack.length - 1].returnVal = 1;
      snap('rec_base_ret', '🛑 Abbruchbedingung (Basisfall) erreicht! Kleinste Puppe gibt 1 zurück – ohne Stopp liefe es endlos!', n, 1);
      stack.pop();
      return 1;
    }

    snap('rec_call', `⬇️ fakultaet(${n}) pausiert und ruft sich selbst mit ${n - 1} auf.`, n);
    const sub = run(n - 1);
    stack[stack.length - 1].vars.sub = sub;
    const res = n * sub;
    stack[stack.length - 1].returnVal = res;
    snap('rec_mul', `⬆️ Puppe ${n - 1} lieferte ${sub} zurück! Jetzt rechnen wir ${n} × ${sub} = ${res} und geben ${res} nach oben.`, n, res);
    stack.pop();
    return res;
  }

  const finalRes = run(nMax);
  steps.push({
    nr: steps.length,
    template: 'recursion',
    stmtId: 'rec_done',
    eli10: `🎉 Alle Matroschka-Puppen wieder zu! Endergebnis: ${nMax}! = ${finalRes}.`,
    frames: [{ name: 'Endergebnis', vars: { [`fakultaet(${nMax})`]: finalRes } }],
    heap: [],
    traceCols: ['Tiefe', 'n', 'sub', 'return'],
    traceRow: { Tiefe: 0, n: nMax, sub: 'fertig', return: finalRes },
  });

  return steps;
}
