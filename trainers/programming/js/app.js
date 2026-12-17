/**
 * Main UI Controller for Programmier- & Algorithmen-Trainer (IHK FIAE).
 * Pure DOM manipulation (zero innerHTML), 5 Modes, 7 Code/Diagram Views,
 * Interactive Trace Table Quiz, Guided Tour, Glossary & Resizable Layout.
 */

import { defaultProgress } from '../../../shared/quest_tracker.js';
import { GuidedTour } from '../../../shared/tour_engine.js';
import { bindGlossaryModal } from '../../../shared/glossary.js';
import { TrainerLayoutManager } from '../../../shared/layout_manager.js';
import { mountTheoryMode } from '../../../shared/theory_view.js';
import { celebrateQuestSolved, onEnter } from '../../../shared/suite_ux.js';
import { StepTimeline } from './step_engine.js';
import { CODE_TEMPLATES } from './code_templates.js';
import { renderBstSVG, renderPapSVG, renderStruktogramm } from './diagram_svg.js';
import { runSafeCode, runTestSuite } from './mini_interpreter.js';
import { buildRecursionSteps, buildShippingSteps, buildValueVsRefSteps } from './modes/basics_mode.js';
import { ArrayPlayground, buildBinarySearchSteps, buildMatrix2DSteps } from './modes/arrays_mode.js';
import { buildBubblesortSteps, buildInsertionSortSteps, buildSelectionSortSteps } from './modes/sort_mode.js';
import { buildPathfinderSteps, createGridFromPreset, PATH_PRESETS } from './modes/pathfinder_mode.js';
import {
  BUG_CHALLENGES,
  PROGRAMMING_GLOSSARY,
  PROGRAMMING_QUESTS,
  PROGRAMMING_TOUR_STEPS,
} from './programming_content.js';

const completedQuests = new Set(defaultProgress.getCompleted('programming'));
const revealedHints = new Set();

const arraysPg = new ArrayPlayground();

const appState = {
  mode: 'basics', // basics | arrays | sort | pathfinder | workshop
  codeView: 'pseudo', // pseudo | struktogramm | pap | python | js | java | csharp
  quizMode: false,
  quizFeedback: '',

  // Mode 1: Basics
  basicsScenario: 'shipping',
  shippingAmount: 50,
  recursionN: 4,

  // Mode 2: Arrays
  arraysSubView: 'list1d', // list1d | bsearch | matrix2d | structures
  bsearchTarget: 45,

  // Mode 3: Sort
  sortAlgo: 'bubblesort_opt', // bubblesort_opt | bubblesort_basic | selection | insertion
  sortPreset: 'unsorted',
  sortInput: [5, 2, 8, 1, 4],

  // Mode 4: Pathfinder
  pfPreset: 'swamp',
  pfAlgo: 'astar', // astar | dijkstra | bfs | dfs
  pfHeuristic: 'manhattan', // manhattan | euclidean | overestimate
  pfPaintTool: 'wall', // wall | swamp | free | start | goal
  pfMap: createGridFromPreset('swamp'),
  pfBenchmarks: new Map(),

  // Mode 5: Workshop
  workshopChallengeId: BUG_CHALLENGES[0].id,
  workshopCode: BUG_CHALLENGES[0].starterCode,
  workshopOutput: '',
  workshopTestRes: null,

  // Quest tracking
  events: new Set(),
  arrayOpsCount: 0,
  dataStructuresUsed: new Set(),
};

// DOM Elements
const elModeTabs = document.getElementById('mode-tabs');
const elCodeViewTabs = document.getElementById('code-view-tabs');
const elCodeTitle = document.getElementById('code-title');
const elCodeStage = document.getElementById('code-stage');
const elEli10 = document.getElementById('eli10-banner');
const elStepCounter = document.getElementById('step-counter');
const btnStepStart = document.getElementById('btn-step-start');
const btnStepPrev = document.getElementById('btn-step-prev');
const btnStepPlay = document.getElementById('btn-step-play');
const btnStepNext = document.getElementById('btn-step-next');
const selSpeed = document.getElementById('sel-speed');
const btnQuizMode = document.getElementById('btn-quiz-mode');
const elQuizBar = document.getElementById('quiz-bar');
const elTraceScroll = document.getElementById('trace-scroll');
const elStageTitle = document.getElementById('stage-title');
const elStagePill = document.getElementById('stage-pill');
const elStageControls = document.getElementById('stage-controls');
const elStageBody = document.getElementById('stage-body');
const elQuests = document.getElementById('quests-list');
const elQuestProgress = document.getElementById('quest-progress');
const btnReset = document.getElementById('btn-reset');

const timeline = new StepTimeline((step, idx, total, playing) => {
  btnStepPlay.textContent = playing ? '⏸ Pause' : '▶ Play';
  btnStepPrev.disabled = idx <= 0;
  btnStepStart.disabled = idx <= 0;
  btnStepNext.disabled = idx >= total - 1;
  elStepCounter.textContent = total > 0 ? `Schritt ${idx + 1} / ${total}` : 'Schritt 0 / 0';

  if (step) {
    elEli10.textContent = step.eli10 || '';
    trackStepMilestones(step, idx, total);
    renderCodeMirror(step);
    renderTraceTable(step, idx);
    renderVisualStage(step);
    renderQuests();
  }
});

function trackStepMilestones(step, idx, total) {
  const isEnd = idx === total - 1;
  if (!isEnd) return;
  if (step.template === 'shipping' && appState.shippingAmount === 50) appState.events.add('basics:shipping_50_done');
  if (step.template === 'value_vs_ref') appState.events.add('basics:val_ref_done');
  if (step.template === 'recursion') appState.events.add('basics:recursion_done');
  if (step.template === 'binary_search' && step.foundIdx >= 0) appState.events.add('arrays:bsearch_done');
  if (step.template === 'matrix_2d' && step.found) appState.events.add('arrays:matrix_done');
  if (step.template === 'bubblesort' || step.template === 'selection_sort' || step.template === 'insertion_sort') {
    if (step.algo === 'bubblesort_opt' || step.algo === 'bubblesort_basic') {
      if (step.swaps > 0) appState.events.add('sort:bubble_unsorted_done');
      if (step.earlyExit) appState.events.add('sort:early_exit_seen');
      if (appState.sortPreset === 'reversed') appState.events.add('sort:comparison_seen');
    } else {
      appState.events.add('sort:comparison_seen');
    }
  }
  if (step.template === 'astar' && step.found) {
    appState.events.add(`pf:${step.algo}_done`);
    appState.pfBenchmarks.set(`${step.algo}${step.algo === 'astar' ? ` (${step.heuristicMode})` : ''}`, {
      visited: step.visitedCount,
      length: step.pathLength,
      cost: step.pathCost,
    });
  }
}

function renderCodeMirror(step) {
  const tpl = CODE_TEMPLATES[step?.template];
  elCodeStage.replaceChildren();
  if (!tpl) {
    const p = document.createElement('p');
    p.className = 'muted';
    p.textContent = 'Wähle einen Algorithmus oder probiere rechts direkt die Methoden / Werkstatt aus!';
    elCodeStage.appendChild(p);
    return;
  }

  elCodeTitle.textContent = `💻 ${tpl.title}`;
  if (appState.codeView === 'struktogramm') {
    appState.events.add('view:diagram_seen');
    elCodeStage.appendChild(renderStruktogramm(tpl.diagram, step.stmtId));
  } else if (appState.codeView === 'pap') {
    appState.events.add('view:diagram_seen');
    elCodeStage.appendChild(renderPapSVG(tpl.diagram, step.stmtId));
  } else {
    const lines = tpl.languages[appState.codeView] || tpl.languages.pseudo;
    lines.forEach((ln, i) => {
      const row = document.createElement('div');
      row.className = 'code-line' + (ln.id === step.stmtId ? ' active-line' : '');
      const num = document.createElement('span');
      num.className = 'code-ln';
      num.textContent = String(i + 1);
      const code = document.createElement('span');
      code.textContent = ln.code;
      row.append(num, code);
      elCodeStage.appendChild(row);
    });
  }
}

function renderTraceTable(step, curIdx) {
  elTraceScroll.replaceChildren();
  const cols = step?.traceCols || [];
  if (cols.length === 0) {
    const p = document.createElement('p');
    p.className = 'muted';
    p.style.padding = '8px 10px';
    p.textContent = 'Für diesen Modus gibt es keine Schritt-Tracetabelle – nutze die Buttons rechts.';
    elTraceScroll.appendChild(p);
    elQuizBar.hidden = true;
    return;
  }

  // Optional IHK Prediction Quiz ("Rate die nächste Zeile!")
  const nextStep = timeline.steps[curIdx + 1];
  if (appState.quizMode && nextStep && nextStep.traceRow) {
    elQuizBar.hidden = false;
    elQuizBar.replaceChildren();
    const targetCol = cols[Math.min(cols.length - 1, 1)];
    const expected = String(nextStep.traceRow[targetCol]);
    const lbl = document.createElement('span');
    lbl.textContent = `🧠 IHK-Vorhersage für nächsten Schritt: Welchen Wert hat „${targetCol}“ gleich?`;
    const inp = document.createElement('input');
    inp.type = 'text';
    inp.className = 'mini-input';
    inp.placeholder = 'Wert eingeben…';
    const btnCheck = document.createElement('button');
    btnCheck.type = 'button';
    btnCheck.className = 'btn btn-mini-accent';
    btnCheck.textContent = 'Prüfen & Weiter ▶';
    const fb = document.createElement('span');
    fb.textContent = appState.quizFeedback;
    if (appState.quizFeedback.startsWith('✅')) fb.className = 'quiz-ok';
    else if (appState.quizFeedback.startsWith('❌')) fb.className = 'quiz-err';

    const checkPrediction = () => {
      const guess = inp.value.trim();
      if (guess.toLowerCase() === expected.toLowerCase()) {
        appState.quizFeedback = `✅ Richtig! „${targetCol}“ wird genau ${expected}.`;
      } else {
        appState.quizFeedback = `❌ Knapp daneben: Erwartet war „${expected}“ (du hattest „${guess || 'leer'}“). Schau links auf die markierte Zeile!`;
      }
      timeline.next();
    };
    btnCheck.addEventListener('click', checkPrediction);
    onEnter(inp, checkPrediction);
    elQuizBar.append(lbl, inp, btnCheck, fb);
  } else {
    elQuizBar.hidden = true;
  }

  const tbl = document.createElement('table');
  tbl.className = 'trace-tbl';
  const thead = document.createElement('thead');
  const htr = document.createElement('tr');
  const thStep = document.createElement('th');
  thStep.textContent = '#';
  htr.appendChild(thStep);
  for (const c of cols) {
    const th = document.createElement('th');
    th.textContent = c;
    htr.appendChild(th);
  }
  thead.appendChild(htr);

  const tbody = document.createElement('tbody');
  const startRow = Math.max(0, curIdx - 14);
  for (let i = startRow; i <= curIdx; i++) {
    const s = timeline.steps[i];
    if (!s || !s.traceRow) continue;
    const tr = document.createElement('tr');
    if (i === curIdx) tr.className = 'trace-cur';
    const tdN = document.createElement('td');
    tdN.textContent = String(i + 1);
    tr.appendChild(tdN);
    for (const c of cols) {
      const td = document.createElement('td');
      td.textContent = String(s.traceRow[c] ?? '–');
      tr.appendChild(td);
    }
    tbody.appendChild(tr);
  }
  tbl.append(thead, tbody);
  elTraceScroll.appendChild(tbl);
  elTraceScroll.scrollTop = elTraceScroll.scrollHeight;
}

// =========================================================
// MODE LOADERS & RENDERERS
// =========================================================

function loadBasics() {
  elStageTitle.textContent = '⚙️ Grundlagen, Funktionen, Call-Stack & Speicher';
  elStageControls.replaceChildren();

  const scenarios = [
    { id: 'shipping', label: '1. Versandkosten & Modulo' },
    { id: 'value_vs_ref', label: '2. Saftpresse & Zimmerschlüssel (Value vs. Ref)' },
    { id: 'recursion', label: '3. Matroschka-Rekursion (n!)' },
  ];
  for (const sc of scenarios) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = appState.basicsScenario === sc.id ? 'btn btn-primary btn-mini' : 'btn btn-mini';
    b.textContent = sc.label;
    b.addEventListener('click', () => {
      appState.basicsScenario = sc.id;
      loadBasics();
    });
    elStageControls.appendChild(b);
  }

  if (appState.basicsScenario === 'shipping') {
    const lbl = document.createElement('span');
    lbl.textContent = 'Warenkorb (€):';
    for (const amt of [49, 50, 51]) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = appState.shippingAmount === amt ? 'btn btn-mini-accent' : 'btn btn-mini';
      b.textContent = `${amt} €`;
      b.addEventListener('click', () => {
        appState.shippingAmount = amt;
        loadBasics();
      });
      elStageControls.appendChild(b);
    }
    elStageControls.insertBefore(lbl, elStageControls.children[3]);
    elStagePill.textContent = `Grenzfall-Test: ${appState.shippingAmount} €`;
    timeline.load(buildShippingSteps(appState.shippingAmount));
  } else if (appState.basicsScenario === 'value_vs_ref') {
    elStagePill.textContent = 'Fotokopie vs. Zimmerschlüssel';
    timeline.load(buildValueVsRefSteps());
  } else {
    for (const n of [3, 4, 5]) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = appState.recursionN === n ? 'btn btn-mini-accent' : 'btn btn-mini';
      b.textContent = `${n}!`;
      b.addEventListener('click', () => {
        appState.recursionN = n;
        loadBasics();
      });
      elStageControls.appendChild(b);
    }
    elStagePill.textContent = `Matroschka fakultaet(${appState.recursionN})`;
    timeline.load(buildRecursionSteps(appState.recursionN));
  }
}

function renderBasicsStage(step) {
  elStageBody.replaceChildren();
  const grid = document.createElement('div');
  grid.className = 'stack-heap-grid';

  // Left: Call Stack
  const stackBox = document.createElement('div');
  stackBox.className = 'viz-box';
  const h1 = document.createElement('h3');
  h1.textContent = '📦 Call-Stack (Aktive Funktions-Kartons & Schubladen)';
  stackBox.appendChild(h1);

  for (const fr of step.frames || []) {
    const fc = document.createElement('div');
    fc.className = 'frame-card';
    const ft = document.createElement('div');
    ft.className = 'frame-title';
    ft.textContent = `⚙️ ${fr.name}`;
    fc.appendChild(ft);
    for (const [k, v] of Object.entries(fr.vars || {})) {
      const row = document.createElement('div');
      row.className = 'var-row';
      const rk = document.createElement('span');
      rk.textContent = k;
      const rv = document.createElement('strong');
      rv.textContent = String(v);
      row.append(rk, rv);
      fc.appendChild(row);
    }
    if (fr.returnVal !== null && fr.returnVal !== undefined) {
      const rr = document.createElement('div');
      rr.className = 'var-row var-ret';
      const rk = document.createElement('span');
      rk.textContent = '🧃 return (Ausgabe)';
      const rv = document.createElement('strong');
      rv.textContent = String(fr.returnVal);
      rr.append(rk, rv);
      fc.appendChild(rr);
    }
    stackBox.appendChild(fc);
  }

  // Right: Heap / Memory
  const heapBox = document.createElement('div');
  heapBox.className = 'viz-box';
  const h2 = document.createElement('h3');
  h2.textContent = '🏠 Gemeinsamer Speicher (Heap für Arrays/Objekte)';
  heapBox.appendChild(h2);
  if ((step.heap || []).length === 0) {
    const m = document.createElement('p');
    m.className = 'muted';
    m.style.fontSize = '0.78rem';
    m.textContent = 'In diesem Beispiel liegen alle Werte direkt als einfache Zahlen (Call-by-Value) in den Schubladen links.';
    heapBox.appendChild(m);
  } else {
    for (const obj of step.heap) {
      const fc = document.createElement('div');
      fc.className = 'frame-card';
      const ft = document.createElement('div');
      ft.className = 'frame-title';
      ft.textContent = `🔑 ${obj.id} · ${obj.label}`;
      const row = document.createElement('div');
      row.className = 'locker-row';
      obj.items.forEach((v, i) => {
        const lk = document.createElement('div');
        lk.className = 'locker' + (i === obj.items.length - 1 && obj.items.length > 2 ? ' is-found' : '');
        const li = document.createElement('div');
        li.className = 'locker-idx';
        li.textContent = `[${i}]`;
        const lv = document.createElement('div');
        lv.className = 'locker-val';
        lv.textContent = String(v);
        lk.append(li, lv);
        row.appendChild(lk);
      });
      fc.append(ft, row);
      heapBox.appendChild(fc);
    }
  }

  grid.append(stackBox, heapBox);
  elStageBody.appendChild(grid);
}

// =========================================================
// MODE 2: ARRAYS, 2D MATRIX, SEARCH & DATA STRUCTURES
// =========================================================

function loadArrays() {
  elStageTitle.textContent = '📦 Arrays, Listen, 2D-Kinosaal, Suchen & Datenstrukturen';
  elStageControls.replaceChildren();

  const subs = [
    { id: 'list1d', label: '1. 1D-Liste & Methoden' },
    { id: 'bsearch', label: '2. ✂️ Binäre Suche (Halbier-Trick)' },
    { id: 'matrix2d', label: '3. 🎬 2D-Kinosaal (Matrix)' },
    { id: 'structures', label: '4. 🥞 Stack · 🍦 Queue · 🏷️ Map · 🌳 Baum' },
  ];
  for (const s of subs) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = appState.arraysSubView === s.id ? 'btn btn-primary btn-mini' : 'btn btn-mini';
    b.textContent = s.label;
    b.addEventListener('click', () => {
      appState.arraysSubView = s.id;
      loadArrays();
    });
    elStageControls.appendChild(b);
  }

  if (appState.arraysSubView === 'bsearch') {
    for (const t of [17, 45, 72, 99]) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = appState.bsearchTarget === t ? 'btn btn-mini-accent' : 'btn btn-mini';
      b.textContent = `Suche ${t}`;
      b.addEventListener('click', () => {
        appState.bsearchTarget = t;
        loadArrays();
      });
      elStageControls.appendChild(b);
    }
    elStagePill.textContent = `Binäre Suche O(log n) nach ${appState.bsearchTarget}`;
    timeline.load(buildBinarySearchSteps([3, 8, 12, 17, 23, 31, 45, 58, 72], appState.bsearchTarget));
  } else if (appState.arraysSubView === 'matrix2d') {
    elStagePill.textContent = '2D-Array saal[reihe][platz]';
    timeline.load(buildMatrix2DSteps(arraysPg.matrix));
  } else {
    elStagePill.textContent = appState.arraysSubView === 'list1d' ? `Länge: ${arraysPg.list.length} (Index 0..${Math.max(0, arraysPg.list.length - 1)})` : 'IHK-Datenstrukturen';
    timeline.load([{ nr: 0, template: null, eli10: arraysPg.lastAction, traceCols: [] }]);
    renderArraysInteractive();
  }
}

function renderArraysInteractive() {
  elStageBody.replaceChildren();
  if (appState.arraysSubView === 'list1d') {
    const box = document.createElement('div');
    box.className = 'viz-box';
    const h = document.createElement('h3');
    h.textContent = `🗄️ Deine Schließfach-Reihe (Länge = ${arraysPg.list.length} · gültige Indizes: 0 bis ${Math.max(0, arraysPg.list.length - 1)})`;
    box.appendChild(h);

    const row = document.createElement('div');
    row.className = 'locker-row';
    arraysPg.list.forEach((v, i) => {
      const lk = document.createElement('div');
      lk.className = 'locker' + (i === arraysPg.lastHighlightIdx ? ' is-hl' : '');
      const li = document.createElement('div');
      li.className = 'locker-idx';
      li.textContent = `Index [${i}]`;
      const lv = document.createElement('div');
      lv.className = 'locker-val';
      lv.textContent = String(v);
      lk.append(li, lv);
      row.appendChild(lk);
    });
    box.appendChild(row);

    // Interactive method bar
    const ctrl = document.createElement('div');
    ctrl.className = 'pill-row';
    ctrl.style.marginTop = '10px';
    const valInp = document.createElement('input');
    valInp.className = 'mini-input';
    valInp.style.width = '68px';
    valInp.value = '42';
    valInp.title = 'Wert für push / insert / indexOf';
    const idxInp = document.createElement('input');
    idxInp.className = 'mini-input';
    idxInp.style.width = '54px';
    idxInp.value = '1';
    idxInp.title = 'Index für insert / remove';

    const mkBtn = (txt, cls, fn) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = cls;
      b.textContent = txt;
      b.addEventListener('click', () => {
        fn();
        appState.arrayOpsCount = arraysPg.opsUsed.size;
        if (arraysPg.opsUsed.has('filter') || arraysPg.opsUsed.has('map')) {
          appState.events.add('arrays:transform_used');
        }
        elEli10.textContent = arraysPg.lastError || arraysPg.lastAction;
        elStagePill.textContent = `Länge: ${arraysPg.list.length}`;
        renderArraysInteractive();
        renderArrayCodeBox();
        renderQuests();
      });
      return b;
    };

    ctrl.append(
      valInp,
      mkBtn('+ push / append', 'btn btn-mini-accent', () => arraysPg.push(valInp.value)),
      mkBtn('- pop (letztes)', 'btn btn-mini', () => arraysPg.pop()),
      idxInp,
      mkBtn('📥 insert(idx, val)', 'btn btn-mini', () => arraysPg.insert(idxInp.value, valInp.value)),
      mkBtn('🗑️ remove(idx)', 'btn btn-mini', () => arraysPg.removeAt(idxInp.value)),
      mkBtn('🔍 indexOf(val)', 'btn btn-mini', () => arraysPg.indexOf(valInp.value)),
      mkBtn('✂️ slice(1,3)', 'btn btn-mini', () => arraysPg.slice(1, 3)),
      mkBtn('🎯 filter(>10)', 'btn btn-mini', () => arraysPg.filterGreater(10)),
      mkBtn('✨ map(×2)', 'btn btn-mini', () => arraysPg.mapDouble()),
      mkBtn('📊 Min/Max/Summe', 'btn btn-mini', () => arraysPg.stats()),
      mkBtn('🚫 Fehler-Test [99]', 'btn btn-mini btn-danger-ghost', () => arraysPg.removeAt(99))
    );
    box.appendChild(ctrl);

    const status = document.createElement('div');
    status.className = arraysPg.lastError ? 'test-row fail' : 'test-row pass';
    status.style.marginTop = '8px';
    status.textContent = arraysPg.lastError || arraysPg.lastAction;
    box.appendChild(status);
    elStageBody.appendChild(box);
    renderArrayCodeBox();
    return;
  }

  // Subview 4: Stack, Queue, HashMap & Binary Search Tree
  const grid = document.createElement('div');
  grid.className = 'ds-grid';

  // Stack (LIFO)
  const stBox = document.createElement('div');
  stBox.className = 'viz-box';
  const sh = document.createElement('h3');
  sh.textContent = '🥞 Stack (LIFO – Pfannkuchen-Stapel)';
  const sd = document.createElement('p');
  sd.className = 'muted';
  sd.style.fontSize = '0.74rem';
  sd.textContent = 'Zuletzt draufgelegt = zuerst wieder runter! (Motor von DFS & Call-Stack)';
  const sList = document.createElement('div');
  sList.className = 'pill-row';
  [...arraysPg.stack].reverse().forEach((item, idx) => {
    const ch = document.createElement('span');
    ch.className = 'ds-chip';
    ch.textContent = idx === 0 ? `⬆ ${item} (oben)` : item;
    sList.appendChild(ch);
  });
  const sBtns = document.createElement('div');
  sBtns.className = 'pill-row';
  const sp = document.createElement('button');
  sp.className = 'btn btn-mini-accent';
  sp.textContent = '+ push (oben drauf)';
  sp.addEventListener('click', () => { arraysPg.stackPush(); appState.dataStructuresUsed.add('stack'); renderArraysInteractive(); renderQuests(); });
  const spo = document.createElement('button');
  spo.className = 'btn btn-mini';
  spo.textContent = '- pop (obersten nehmen)';
  spo.addEventListener('click', () => { arraysPg.stackPop(); appState.dataStructuresUsed.add('stack'); renderArraysInteractive(); renderQuests(); });
  sBtns.append(sp, spo);
  stBox.append(sh, sd, sList, sBtns);

  // Queue (FIFO)
  const qBox = document.createElement('div');
  qBox.className = 'viz-box';
  const qh = document.createElement('h3');
  qh.textContent = '🍦 Queue (FIFO – Eisdielen-Schlange)';
  const qd = document.createElement('p');
  qd.className = 'muted';
  qd.style.fontSize = '0.74rem';
  qd.textContent = 'Wer zuerst ansteht, wird zuerst bedient! (Motor von BFS)';
  const qList = document.createElement('div');
  qList.className = 'pill-row';
  arraysPg.queue.forEach((item, idx) => {
    const ch = document.createElement('span');
    ch.className = 'ds-chip';
    ch.textContent = idx === 0 ? `👉 ${item} (vorn)` : item;
    qList.appendChild(ch);
  });
  const qBtns = document.createElement('div');
  qBtns.className = 'pill-row';
  const qe = document.createElement('button');
  qe.className = 'btn btn-mini-accent';
  qe.textContent = '+ enqueue (hinten anstellen)';
  qe.addEventListener('click', () => { arraysPg.queueEnqueue(); appState.dataStructuresUsed.add('queue'); renderArraysInteractive(); renderQuests(); });
  const qde = document.createElement('button');
  qde.className = 'btn btn-mini';
  qde.textContent = '- dequeue (ersten bedienen)';
  qde.addEventListener('click', () => { arraysPg.queueDequeue(); appState.dataStructuresUsed.add('queue'); renderArraysInteractive(); renderQuests(); });
  qBtns.append(qe, qde);
  qBox.append(qh, qd, qList, qBtns);

  // HashMap
  const mBox = document.createElement('div');
  mBox.className = 'viz-box';
  const mh = document.createElement('h3');
  mh.textContent = '🏷️ HashMap / Dictionary (O(1) Garderobenmarke)';
  const mList = document.createElement('div');
  mList.className = 'pill-row';
  for (const [k, v] of arraysPg.hashMap.entries()) {
    const ch = document.createElement('span');
    ch.className = 'ds-chip';
    ch.textContent = `"${k}" → ${v}`;
    mList.appendChild(ch);
  }
  const mBtns = document.createElement('div');
  mBtns.className = 'pill-row';
  const mAdd = document.createElement('button');
  mAdd.className = 'btn btn-mini-accent';
  mAdd.textContent = '+ Marke "99" → Grüne Mütze';
  mAdd.addEventListener('click', () => { arraysPg.mapPut('99', 'Grüne Mütze'); appState.dataStructuresUsed.add('hashmap'); renderArraysInteractive(); renderQuests(); });
  mBtns.append(mAdd);
  mBox.append(mh, mList, mBtns);

  grid.append(stBox, qBox, mBox);
  elStageBody.appendChild(grid);

  // Binary Search Tree (BST)
  const bstBox = document.createElement('div');
  bstBox.className = 'viz-box';
  const bh = document.createElement('h3');
  bh.textContent = '🌳 Binärer Suchbaum (BST: Links = kleiner · Rechts = größer)';
  const bCtrl = document.createElement('div');
  bCtrl.className = 'pill-row';
  const bInp = document.createElement('input');
  bInp.className = 'mini-input';
  bInp.style.width = '72px';
  bInp.value = '35';
  const bIns = document.createElement('button');
  bIns.className = 'btn btn-mini-accent';
  bIns.textContent = '+ Zahl einfügen';
  bIns.addEventListener('click', () => {
    const path = arraysPg.bstInsert(bInp.value);
    appState.dataStructuresUsed.add('bst');
    elEli10.textContent = `🌳 ${bInp.value} eingeordnet über Weg: ${path.join(' → ')}. In-Order sortiert: [${arraysPg.bstInOrder().join(', ')}]`;
    renderArraysInteractive();
    renderQuests();
  });
  const bSrch = document.createElement('button');
  bSrch.className = 'btn btn-mini';
  bSrch.textContent = '🔍 Im Baum suchen';
  bSrch.addEventListener('click', () => {
    const r = arraysPg.bstSearch(bInp.value);
    appState.dataStructuresUsed.add('bst');
    elEli10.textContent = r.found
      ? `🎉 ${bInp.value} in nur ${r.path.length} Schritten gefunden: ${r.path.join(' → ')}!`
      : `❌ ${bInp.value} nicht im Baum (geprüft: ${r.path.join(' → ')}).`;
    renderArraysInteractive();
    renderQuests();
  });
  const inOrd = document.createElement('span');
  inOrd.className = 'pill';
  inOrd.textContent = `In-Order (sortiert): [${arraysPg.bstInOrder().join(', ')}]`;
  bCtrl.append(bInp, bIns, bSrch, inOrd);
  bstBox.append(bh, bCtrl, renderBstSVG(arraysPg.bstRoot, arraysPg.bstHighlight, arraysPg.bstFound));
  elStageBody.appendChild(bstBox);
}

function renderArrayCodeBox() {
  elCodeStage.replaceChildren();
  elCodeTitle.textContent = '💻 Letzte Array-Methode in allen 5 Sprachen';
  for (const [lang, code] of Object.entries(arraysPg.lastCode)) {
    const row = document.createElement('div');
    row.className = 'code-line' + (lang === appState.codeView ? ' active-line' : '');
    const l = document.createElement('span');
    l.className = 'code-ln';
    l.style.minWidth = '58px';
    l.textContent = lang.toUpperCase();
    const c = document.createElement('span');
    c.textContent = code;
    row.append(l, c);
    elCodeStage.appendChild(row);
  }
}

function renderBinarySearchStage(step) {
  elStageBody.replaceChildren();
  const box = document.createElement('div');
  box.className = 'viz-box';
  const h = document.createElement('h3');
  h.textContent = `✂️ Sortiertes Array – Suche nach ${step.target} (Bereich: [${step.links}..${step.rechts}] · Mitte: ${step.mitte >= 0 ? step.mitte : '–'})`;
  box.appendChild(h);
  const row = document.createElement('div');
  row.className = 'locker-row';
  step.arr.forEach((v, i) => {
    const lk = document.createElement('div');
    let cls = 'locker';
    if (i === step.foundIdx) cls += ' is-found';
    else if (i === step.mitte) cls += ' is-hl';
    else if (i < step.links || i > step.rechts) cls += ' is-dim';
    lk.className = cls;
    const li = document.createElement('div');
    li.className = 'locker-idx';
    li.textContent = `[${i}]${i === step.mitte ? ' ⬆' : ''}`;
    const lv = document.createElement('div');
    lv.className = 'locker-val';
    lv.textContent = String(v);
    lk.append(li, lv);
    row.appendChild(lk);
  });
  box.appendChild(row);
  elStageBody.appendChild(box);
}

function renderMatrixStage(step) {
  elStageBody.replaceChildren();
  const box = document.createElement('div');
  box.className = 'viz-box';
  const h = document.createElement('h3');
  h.textContent = '🎬 2D-Kinosaal saal[reihe][platz] (Klicke Stühle an zum Umschalten: 0 = frei, 1 = besetzt)';
  box.appendChild(h);

  const g = document.createElement('div');
  g.className = 'cinema-grid';
  g.style.gridTemplateColumns = `repeat(${step.matrix[0].length}, 64px)`;
  step.matrix.forEach((rowArr, r) => {
    rowArr.forEach((val, s) => {
      const cell = document.createElement('div');
      let cls = 'seat-cell' + (val === 1 ? ' taken' : '');
      if (step.found && step.found[0] === r && step.found[1] === s) cls += ' found-seat';
      else if (step.r === r && step.s === s) cls += ' scanning';
      cell.className = cls;
      const top = document.createElement('div');
      top.textContent = `[${r}][${s}]`;
      const bot = document.createElement('strong');
      bot.textContent = val === 0 ? '0 Frei' : '1 Voll';
      cell.append(top, bot);
      cell.addEventListener('click', () => {
        arraysPg.matrix[r][s] = arraysPg.matrix[r][s] === 0 ? 1 : 0;
        timeline.load(buildMatrix2DSteps(arraysPg.matrix));
      });
      g.appendChild(cell);
    });
  });
  box.appendChild(g);
  elStageBody.appendChild(box);
}

// =========================================================
// MODE 3: SORTING LAB (BUBBLESORT + SELECTION + INSERTION)
// =========================================================

function loadSort() {
  elStageTitle.textContent = '🫧 Sortierlabor – Bubblesort, Dreieckstausch (temp) & Big-O';
  elStageControls.replaceChildren();

  const algos = [
    { id: 'bubblesort_opt', label: '🫧 Bubblesort (mit Flag)' },
    { id: 'bubblesort_basic', label: 'Bubblesort (ohne Flag)' },
    { id: 'selection', label: '🃏 Selection Sort' },
    { id: 'insertion', label: '✋ Insertion Sort' },
  ];
  for (const a of algos) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = appState.sortAlgo === a.id ? 'btn btn-primary btn-mini' : 'btn btn-mini';
    b.textContent = a.label;
    b.addEventListener('click', () => {
      appState.sortAlgo = a.id;
      loadSort();
    });
    elStageControls.appendChild(b);
  }

  const presets = [
    { id: 'unsorted', label: 'Unsortiert [5,2,8,1,4]', arr: [5, 2, 8, 1, 4] },
    { id: 'sorted', label: 'Schon sortiert [1,2,3,4,5]', arr: [1, 2, 3, 4, 5] },
    { id: 'reversed', label: 'Umgekehrt [5,4,3,2,1]', arr: [5, 4, 3, 2, 1] },
  ];
  for (const pr of presets) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = appState.sortPreset === pr.id ? 'btn btn-mini-accent' : 'btn btn-mini';
    b.textContent = pr.label;
    b.addEventListener('click', () => {
      appState.sortPreset = pr.id;
      appState.sortInput = [...pr.arr];
      loadSort();
    });
    elStageControls.appendChild(b);
  }

  let steps;
  if (appState.sortAlgo === 'bubblesort_opt') steps = buildBubblesortSteps(appState.sortInput, { optimized: true });
  else if (appState.sortAlgo === 'bubblesort_basic') steps = buildBubblesortSteps(appState.sortInput, { optimized: false });
  else if (appState.sortAlgo === 'selection') steps = buildSelectionSortSteps(appState.sortInput);
  else steps = buildInsertionSortSteps(appState.sortInput);

  elStagePill.textContent = `${appState.sortInput.length} Zahlen · ${steps.length} Schritte`;
  timeline.load(steps);
}

function renderSortStage(step) {
  elStageBody.replaceChildren();
  const arena = document.createElement('div');
  arena.className = 'sort-arena';

  const bars = document.createElement('div');
  bars.className = 'bars-wrap';
  const maxVal = Math.max(1, ...step.arr);
  step.arr.forEach((v, idx) => {
    const col = document.createElement('div');
    col.className = 'bar-col';
    const rect = document.createElement('div');
    let cls = 'bar-rect';
    if (step.swapPair?.includes(idx)) cls += ' is-swap';
    else if (step.comparePair?.includes(idx)) cls += ' is-cmp';
    else if (idx >= step.sortedFrom || (step.sortedUntil && idx < step.sortedUntil)) cls += ' is-sorted';
    rect.className = cls;
    rect.style.height = `${Math.max(28, Math.round((v / maxVal) * 155))}px`;
    rect.textContent = String(v);

    const lbl = document.createElement('div');
    lbl.className = 'bar-idx';
    const ptr = idx === step.j ? 'j' : idx === step.j + 1 ? 'j+1' : '';
    lbl.textContent = `[${idx}]${ptr ? ' ' + ptr : ''}`;
    col.append(rect, lbl);
    bars.appendChild(col);
  });

  // 3rd Empty Glass ("temp") for Triangle Swap!
  const glass = document.createElement('div');
  glass.className = 'temp-glass';
  const glTitle = document.createElement('div');
  glTitle.style.fontSize = '0.73rem';
  glTitle.style.color = '#fdba74';
  glTitle.textContent = '🥤 Hilfsglas (temp)';
  const glVal = document.createElement('div');
  glVal.className = 'temp-glass-val';
  glVal.textContent = step.tempVal !== null && step.tempVal !== undefined ? String(step.tempVal) : 'leer';
  const glSub = document.createElement('div');
  glSub.className = 'muted';
  glSub.style.fontSize = '0.68rem';
  glSub.textContent = 'Cola & Fanta sicher umfüllen!';
  glass.append(glTitle, glVal, glSub);

  arena.append(bars, glass);
  elStageBody.appendChild(arena);

  const metrics = document.createElement('div');
  metrics.className = 'metrics-strip';
  const pills = [
    `⚖️ Vergleiche: ${step.comparisons}`,
    `🔁 Tausche: ${step.swaps}`,
    `🚩 getauscht-Flag: ${step.getauscht ? 'WAHR' : 'FALSCH'}`,
    step.earlyExit ? '⚡ Best Case O(n) Frühabbruch!' : '📈 Worst Case: O(n²)',
  ];
  for (const txt of pills) {
    const p = document.createElement('span');
    p.className = 'pill';
    p.textContent = txt;
    metrics.appendChild(p);
  }
  elStageBody.appendChild(metrics);
}

// =========================================================
// MODE 4: PATHFINDING LAB (A*, DIJKSTRA, BFS, DFS)
// =========================================================

function loadPathfinder() {
  elStageTitle.textContent = '🗺️ Pathfinding-Labor – Schatzsuche mit A-Stern (A*), Dijkstra, BFS & DFS';
  elStageControls.replaceChildren();

  const algos = [
    { id: 'astar', label: '⭐ A-Stern (A*)' },
    { id: 'dijkstra', label: '🥾 Dijkstra (h=0)' },
    { id: 'bfs', label: '🌊 BFS (Wasserwelle)' },
    { id: 'dfs', label: '🧶 DFS (Wollfaden)' },
  ];
  for (const a of algos) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = appState.pfAlgo === a.id ? 'btn btn-primary btn-mini' : 'btn btn-mini';
    b.textContent = a.label;
    b.addEventListener('click', () => {
      appState.pfAlgo = a.id;
      loadPathfinder();
    });
    elStageControls.appendChild(b);
  }

  if (appState.pfAlgo === 'astar') {
    const selH = document.createElement('select');
    selH.className = 'mini-select';
    for (const [k, label] of [
      ['manhattan', 'Kompass: Manhattan'],
      ['euclidean', 'Kompass: Luftlinie'],
      ['overestimate', '⚠️ Übertreibend (h×3)'],
    ]) {
      const opt = document.createElement('option');
      opt.value = k;
      opt.textContent = label;
      if (k === appState.pfHeuristic) opt.selected = true;
      selH.appendChild(opt);
    }
    selH.addEventListener('change', () => {
      appState.pfHeuristic = selH.value;
      loadPathfinder();
    });
    elStageControls.appendChild(selH);
  }

  const selMap = document.createElement('select');
  selMap.className = 'mini-select';
  for (const [k, pr] of Object.entries(PATH_PRESETS)) {
    const opt = document.createElement('option');
    opt.value = k;
    opt.textContent = pr.name;
    if (k === appState.pfPreset) opt.selected = true;
    selMap.appendChild(opt);
  }
  selMap.addEventListener('change', () => {
    appState.pfPreset = selMap.value;
    appState.pfMap = createGridFromPreset(selMap.value);
    appState.pfBenchmarks.clear();
    loadPathfinder();
  });
  elStageControls.appendChild(selMap);

  const tools = [
    { id: 'wall', label: '🪨 Mauer' },
    { id: 'swamp', label: '🌊 Sumpf (5)' },
    { id: 'free', label: '🟩 Frei' },
    { id: 'start', label: '🧭 Start' },
    { id: 'goal', label: '🏆 Schatz' },
  ];
  for (const tl of tools) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = appState.pfPaintTool === tl.id ? 'btn btn-mini-accent' : 'btn btn-mini';
    b.textContent = tl.label;
    b.addEventListener('click', () => {
      appState.pfPaintTool = tl.id;
      loadPathfinder();
    });
    elStageControls.appendChild(b);
  }

  const steps = buildPathfinderSteps(appState.pfMap, { algo: appState.pfAlgo, heuristicMode: appState.pfHeuristic });
  elStagePill.textContent = `${appState.pfAlgo.toUpperCase()} · ${steps.length} Schritte`;
  timeline.load(steps);
}

function renderPathfinderStage(step) {
  elStageBody.replaceChildren();
  const wrap = document.createElement('div');
  wrap.className = 'pf-layout';

  // Left: Interactive 2D Grid Map
  const gridEl = document.createElement('div');
  gridEl.className = 'pf-grid';
  gridEl.style.gridTemplateColumns = `repeat(${step.cols}, minmax(44px, 1fr))`;

  for (let r = 0; r < step.rows; r++) {
    for (let c = 0; c < step.cols; c++) {
      const k = `${r},${c}`;
      const isStart = r === step.start[0] && c === step.start[1];
      const isGoal = r === step.goal[0] && c === step.goal[1];
      const val = step.grid[r][c];
      const info = step.cells[k];

      const cell = document.createElement('div');
      let cls = 'pf-cell';
      if (val === 1) cls += ' wall';
      else if (val === 5) cls += ' swamp';
      if (info?.inPath) cls += ' path';
      else if (info?.isCurrent) cls += ' current';
      else if (info?.inClosed) cls += ' closed';
      else if (info?.inOpen) cls += ' open';
      if (isStart) cls += ' start';
      if (isGoal) cls += ' goal';
      cell.className = cls;
      cell.title = `Feld (${r},${c})${val === 5 ? ' · Sumpf (Kosten 5)' : val === 1 ? ' · Mauer' : ' · Frei (Kosten 1)'} – klicken zum Malen`;

      if (info && val !== 1) {
        const gh = document.createElement('div');
        gh.className = 'pf-gh';
        const gEl = document.createElement('span');
        gEl.textContent = `g${info.g ?? ''}`;
        const hEl = document.createElement('span');
        hEl.textContent = step.algo === 'astar' ? `h${info.h ?? ''}` : '';
        gh.append(gEl, hEl);
        cell.appendChild(gh);
      }

      if (isStart) {
        const ic = document.createElement('div');
        ic.className = 'pf-icon';
        ic.textContent = '🧭';
        cell.appendChild(ic);
      } else if (isGoal) {
        const ic = document.createElement('div');
        ic.className = 'pf-icon';
        ic.textContent = '🏆';
        cell.appendChild(ic);
      } else if (val === 1) {
        const ic = document.createElement('div');
        ic.className = 'pf-icon';
        ic.textContent = '🪨';
        cell.appendChild(ic);
      } else if (info) {
        const fEl = document.createElement('div');
        fEl.className = 'pf-f';
        fEl.textContent = step.algo === 'astar' ? `f=${info.f}` : `g=${info.g}`;
        cell.appendChild(fEl);
      } else if (val === 5) {
        const ic = document.createElement('div');
        ic.className = 'pf-icon';
        ic.textContent = '🌊5';
        cell.appendChild(ic);
      }

      if (info?.arrow && !isStart) {
        const ar = document.createElement('span');
        ar.className = 'pf-arrow';
        ar.textContent = info.arrow;
        cell.appendChild(ar);
      }

      cell.addEventListener('click', () => {
        if (appState.pfPaintTool === 'start') {
          appState.pfMap.start = [r, c];
          appState.pfMap.grid[r][c] = 0;
        } else if (appState.pfPaintTool === 'goal') {
          appState.pfMap.goal = [r, c];
          appState.pfMap.grid[r][c] = 0;
        } else if (!isStart && !isGoal) {
          appState.pfMap.grid[r][c] = appState.pfPaintTool === 'wall' ? 1 : appState.pfPaintTool === 'swamp' ? 5 : 0;
        }
        appState.pfBenchmarks.clear();
        loadPathfinder();
      });

      gridEl.appendChild(cell);
    }
  }

  // Right: Open List + Metrics + Algo Comparison
  const side = document.createElement('div');
  side.className = 'viz-box';
  const h = document.createElement('h3');
  h.textContent = `📝 Merkzettel (Open List: ${step.openList.length}) · Abgehakt: ${step.closedCount}`;
  side.appendChild(h);

  if (step.openList.length === 0) {
    const m = document.createElement('p');
    m.className = 'muted';
    m.style.fontSize = '0.74rem';
    m.textContent = 'Merkzettel ist leer.';
    side.appendChild(m);
  } else {
    step.openList.forEach((it, idx) => {
      const row = document.createElement('div');
      row.className = 'open-item';
      const l = document.createElement('span');
      l.textContent = `${idx === 0 ? '⭐ ' : ''}(${it.key})`;
      const r = document.createElement('span');
      r.textContent = step.algo === 'astar' ? `g=${it.g} + h=${it.h} → f=${it.f}` : `g=${it.g}`;
      row.append(l, r);
      side.appendChild(row);
    });
  }

  if (appState.pfBenchmarks.size > 0) {
    const bh = document.createElement('h3');
    bh.style.marginTop = '10px';
    bh.textContent = '📊 Vergleich auf dieser Karte';
    side.appendChild(bh);
    for (const [name, bm] of appState.pfBenchmarks.entries()) {
      const row = document.createElement('div');
      row.className = 'var-row';
      const k = document.createElement('span');
      k.textContent = name;
      const v = document.createElement('strong');
      v.textContent = `${bm.visited} Felder · Kosten ${bm.cost}`;
      row.append(k, v);
      side.appendChild(row);
    }
  }

  wrap.append(gridEl, side);
  elStageBody.appendChild(wrap);
}

// =========================================================
// MODE 5: SAFE CODE SANDBOX & IHK BUG-HUNT WORKSHOP
// =========================================================

function loadWorkshop() {
  elStageTitle.textContent = '🧪 IHK-Programmier-Werkstatt – Bug-Jagd & automatische Grenzwert-Test-Ampel';
  elStageControls.replaceChildren();

  for (const ch of BUG_CHALLENGES) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = appState.workshopChallengeId === ch.id ? 'btn btn-primary btn-mini' : 'btn btn-mini';
    b.textContent = ch.title;
    b.addEventListener('click', () => {
      appState.workshopChallengeId = ch.id;
      appState.workshopCode = ch.starterCode;
      appState.workshopTestRes = null;
      appState.workshopOutput = '';
      loadWorkshop();
    });
    elStageControls.appendChild(b);
  }

  const ch = BUG_CHALLENGES.find((c) => c.id === appState.workshopChallengeId) || BUG_CHALLENGES[0];
  elStagePill.textContent = '100 % sicher · Zero-eval · Endlosschleifen-Schutz';
  elEli10.textContent = `🧪 Aufgabe: ${ch.eli10}`;
  timeline.load([{ nr: 0, template: null, eli10: `🧪 ${ch.eli10}`, traceCols: [] }]);
  renderWorkshopStage(ch);
}

function renderWorkshopStage(ch) {
  elStageBody.replaceChildren();

  const box = document.createElement('div');
  box.className = 'viz-box';
  const h = document.createElement('h3');
  h.textContent = `✏️ Code bearbeiten (${ch.title})`;
  const ta = document.createElement('textarea');
  ta.className = 'workshop-editor';
  ta.spellcheck = false;
  ta.value = appState.workshopCode;
  ta.addEventListener('input', () => { appState.workshopCode = ta.value; });

  const btns = document.createElement('div');
  btns.className = 'pill-row';
  btns.style.marginTop = '8px';

  const btnTest = document.createElement('button');
  btnTest.type = 'button';
  btnTest.className = 'btn btn-mini-accent';
  btnTest.textContent = '🚦 IHK-Test-Ampel prüfen';
  btnTest.addEventListener('click', () => {
    appState.workshopTestRes = runTestSuite(appState.workshopCode, ch);
    if (appState.workshopTestRes.allPassed) {
      appState.events.add('workshop:challenge_passed');
      elEli10.textContent = '🎉 ALLE GRENZWERT-TESTS GRÜN! Du hast den IHK-Bug wie ein Profi gelöst!';
    } else {
      elEli10.textContent = '🔎 Noch nicht alle Tests grün – lies die Tipps bei den roten Testfällen!';
    }
    renderWorkshopStage(ch);
    renderQuests();
  });

  const btnRun = document.createElement('button');
  btnRun.type = 'button';
  btnRun.className = 'btn btn-mini';
  btnRun.textContent = '▶ Frei ausführen (mit print)';
  btnRun.addEventListener('click', () => {
    const res = runSafeCode(appState.workshopCode);
    appState.workshopOutput = res.ok
      ? `✅ Läuft sauber (${res.ops} Schritte).\nAusgabe: ${res.output.length ? res.output.join('\n') : '(keine print-Ausgabe)'}`
      : `❌ ${res.errorKind}: ${res.error}\n💡 Coach: ${res.coach}`;
    renderWorkshopStage(ch);
  });

  const btnLoopDemo = document.createElement('button');
  btnLoopDemo.type = 'button';
  btnLoopDemo.className = 'btn btn-mini';
  btnLoopDemo.textContent = '🛡️ Endlosschleifen-Schutz testen';
  btnLoopDemo.addEventListener('click', () => {
    const res = runSafeCode('let x = 0;\nwhile (x >= 0) {\n  x++;\n}');
    appState.workshopOutput = `🛡️ ${res.errorKind}: ${res.error}\n💡 Coach: ${res.coach}`;
    renderWorkshopStage(ch);
  });

  btns.append(btnTest, btnRun, btnLoopDemo);
  box.append(h, ta, btns);

  if (appState.workshopOutput) {
    const pre = document.createElement('pre');
    pre.className = 'test-row';
    pre.style.whiteSpace = 'pre-wrap';
    pre.style.marginTop = '8px';
    pre.textContent = appState.workshopOutput;
    box.appendChild(pre);
  }

  if (appState.workshopTestRes) {
    const th = document.createElement('h3');
    th.style.marginTop = '10px';
    th.textContent = appState.workshopTestRes.allPassed
      ? '🟢 Test-Ampel: ALLE TESTS BESTANDEN!'
      : '🔴 Test-Ampel: Noch Fehler gefunden (Grenzwertanalyse)';
    box.appendChild(th);

    for (const r of appState.workshopTestRes.results) {
      const row = document.createElement('div');
      row.className = 'test-row ' + (r.passed ? 'pass' : 'fail');
      const main = document.createElement('div');
      main.textContent = `${r.passed ? '🟢' : '🔴'} ${r.label} · Erwartet: ${JSON.stringify(r.expected)} · Dein Ergebnis: ${JSON.stringify(r.actual)}`;
      row.appendChild(main);
      if (!r.passed && r.coach) {
        const tip = document.createElement('div');
        tip.className = 'coach-tip';
        tip.textContent = `💡 Coach: ${r.coach}`;
        row.appendChild(tip);
      }
      box.appendChild(row);
    }
  }

  elStageBody.appendChild(box);
}

// =========================================================
// DISPATCHER, QUESTS, TOUR, GLOSSARY & LAYOUT MANAGER
// =========================================================

function renderVisualStage(step) {
  if (appState.mode === 'basics') renderBasicsStage(step);
  else if (appState.mode === 'arrays') {
    if (appState.arraysSubView === 'bsearch') renderBinarySearchStage(step);
    else if (appState.arraysSubView === 'matrix2d') renderMatrixStage(step);
  } else if (appState.mode === 'sort') renderSortStage(step);
  else if (appState.mode === 'pathfinder') renderPathfinderStage(step);
}

function switchMode(mode) {
  appState.mode = mode;
  appState.quizFeedback = '';
  for (const b of elModeTabs.querySelectorAll('.mode-tab')) {
    b.classList.toggle('active', b.dataset.mode === mode);
  }
  if (mode === 'basics') loadBasics();
  else if (mode === 'arrays') loadArrays();
  else if (mode === 'sort') loadSort();
  else if (mode === 'pathfinder') loadPathfinder();
  else if (mode === 'workshop') loadWorkshop();
}

function renderQuests() {
  if (!(typeof tour !== 'undefined' && tour.isDemoRunning())) {
    let changed = false;
    for (const q of PROGRAMMING_QUESTS) {
      if (!completedQuests.has(q.id) && q.check(appState)) {
        completedQuests.add(q.id);
        changed = true;
        celebrateQuestSolved('programming', q.title, completedQuests.size, PROGRAMMING_QUESTS.length);
      }
    }
    if (changed) defaultProgress.setCompleted('programming', completedQuests);
  }
  elQuestProgress.textContent = `${completedQuests.size} / ${PROGRAMMING_QUESTS.length} erledigt`;
  elQuests.replaceChildren();
  for (const q of PROGRAMMING_QUESTS) {
    const done = completedQuests.has(q.id);
    const card = document.createElement('div');
    card.className = 'quest-card' + (done ? ' done' : '');
    const top = document.createElement('div');
    top.className = 'quest-top';
    const title = document.createElement('span');
    title.className = 'quest-title';
    title.textContent = `${done ? '✅ ' : '⬜ '}${q.title}`;
    const hb = document.createElement('button');
    hb.type = 'button';
    hb.className = 'btn btn-mini';
    hb.textContent = revealedHints.has(q.id) ? 'Tipp zu' : 'Tipp';
    hb.addEventListener('click', () => {
      if (revealedHints.has(q.id)) revealedHints.delete(q.id);
      else revealedHints.add(q.id);
      renderQuests();
    });
    top.append(title, hb);
    const goal = document.createElement('div');
    goal.textContent = q.goal;
    card.append(top, goal);
    if (revealedHints.has(q.id)) {
      const h = document.createElement('div');
      h.className = 'quest-hint';
      h.textContent = `💡 ${q.hint}`;
      card.appendChild(h);
    }
    elQuests.appendChild(card);
  }
}

// Event Wiring
elModeTabs.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-mode]');
  if (b) switchMode(b.dataset.mode);
});

elCodeViewTabs.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-view]');
  if (!b) return;
  appState.codeView = b.dataset.view;
  for (const t of elCodeViewTabs.querySelectorAll('.view-tab')) {
    t.classList.toggle('active', t.dataset.view === appState.codeView);
  }
  if (appState.mode === 'arrays' && appState.arraysSubView === 'list1d') renderArrayCodeBox();
  else renderCodeMirror(timeline.current());
  renderQuests();
});

btnStepStart.addEventListener('click', () => timeline.reset());
btnStepPrev.addEventListener('click', () => timeline.prev());
btnStepPlay.addEventListener('click', () => timeline.togglePlay());
btnStepNext.addEventListener('click', () => timeline.next());
selSpeed.addEventListener('change', () => timeline.setSpeed(selSpeed.value));

btnQuizMode.addEventListener('click', () => {
  appState.quizMode = !appState.quizMode;
  appState.quizFeedback = '';
  btnQuizMode.textContent = appState.quizMode ? '🧠 Selbst raten: An' : '🧠 Selbst raten: Aus';
  btnQuizMode.className = appState.quizMode ? 'btn btn-mini-accent' : 'btn btn-mini';
  renderTraceTable(timeline.current(), timeline.index);
});

btnReset.addEventListener('click', () => {
  arraysPg.reset();
  appState.pfMap = createGridFromPreset(appState.pfPreset);
  appState.pfBenchmarks.clear();
  appState.workshopTestRes = null;
  appState.workshopOutput = '';
  switchMode(appState.mode);
});

// Guided Tour + Glossary
const tour = new GuidedTour({
  storageKey: 'lern_suite_programming_tour_v1',
  steps: PROGRAMMING_TOUR_STEPS,
  toggleBtn: document.getElementById('btn-tour'),
  barEl: document.getElementById('tour-bar'),
  stepPillEl: document.getElementById('tour-step-pill'),
  badgeEl: document.getElementById('tour-badge'),
  titleEl: document.getElementById('tour-title'),
  textEl: document.getElementById('tour-text'),
  whyEl: document.getElementById('tour-why'),
  demoBtn: document.getElementById('tour-demo'),
  prevBtn: document.getElementById('tour-prev'),
  nextBtn: document.getElementById('tour-next'),
  closeBtn: document.getElementById('tour-close'),
  onDemo: (key) => {
    if (key === 'demo_shipping_pap') {
      appState.basicsScenario = 'shipping';
      appState.shippingAmount = 50;
      appState.codeView = 'pap';
      for (const t of elCodeViewTabs.querySelectorAll('.view-tab')) t.classList.toggle('active', t.dataset.view === 'pap');
      switchMode('basics');
      timeline.play();
    } else if (key === 'demo_arrays') {
      appState.arraysSubView = 'list1d';
      switchMode('arrays');
    } else if (key === 'demo_bubblesort') {
      appState.sortAlgo = 'bubblesort_opt';
      appState.sortPreset = 'unsorted';
      appState.sortInput = [5, 2, 8, 1, 4];
      switchMode('sort');
      timeline.play();
    } else if (key === 'demo_astar') {
      appState.pfAlgo = 'astar';
      appState.pfPreset = 'swamp';
      appState.pfMap = createGridFromPreset('swamp');
      switchMode('pathfinder');
      timeline.play();
    } else if (key === 'demo_workshop') {
      switchMode('workshop');
    }
  },
});

bindGlossaryModal({
  entries: PROGRAMMING_GLOSSARY,
  modalEl: document.getElementById('glossary-modal'),
  gridEl: document.getElementById('glossary-grid'),
  openBtn: document.getElementById('btn-glossary'),
  closeBtn: document.getElementById('gloss-close'),
});

// Resizable Splitters & Fullscreen Focus Buttons
const layout = new TrainerLayoutManager('programming');
layout.attachResetButton(document.querySelector('.topbar-actions'));
layout.splitColumns(document.getElementById('prog-main'), { id: 'cols', defaults: [42, 58], minPx: 270 });
layout.splitRows(document.getElementById('code-panel'), document.getElementById('trace-panel'), {
  id: 'left_trace',
  resizeTarget: 'bottom',
  minTopPx: 160,
  minBottomPx: 110,
});
layout.splitRows(document.getElementById('stage-panel'), document.getElementById('prog-quests-panel'), {
  id: 'right_quests',
  resizeTarget: 'bottom',
  minTopPx: 190,
  minBottomPx: 100,
});
layout.attachMaximize(document.getElementById('stage-panel'), document.getElementById('stage-header'));
layout.attachMaximize(document.getElementById('code-panel'), document.getElementById('code-header'));

mountTheoryMode({
  manifestUrl: 'media/manifest.json',
  practiceSelector: '#mode-tabs, #prog-main',
  practiceLabel: '🧠 Praxis (Algorithmen-Labor)',
  onModeChange: (m) => {
    if (m === 'theory') {
      layout.unmaximize();
      document.querySelectorAll('.tour-spotlight').forEach((el) => el.classList.remove('tour-spotlight'));
    } else {
      tour.render();
    }
  },
});

window.addEventListener('storage', () => {
  const latest = defaultProgress.getCompleted('programming');
  completedQuests.clear();
  for (const id of latest) completedQuests.add(id);
  renderQuests();
});

switchMode('basics');
renderQuests();
tour.render();
