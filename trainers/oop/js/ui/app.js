/**
 * Main UI controller for OOP Fahrzeug-Fabrik.
 * Strictly builds DOM via createElement / textContent (zero innerHTML with user data).
 */

import { defaultProgress } from '../../../../shared/quest_tracker.js';
import { TrainerLayoutManager } from '../../../../shared/layout_manager.js';
import { mountTheoryMode } from '../../../../shared/theory_view.js';
import { attachTerminalHistory, celebrateQuestSolved } from '../../../../shared/suite_ux.js';
import { OOPConsole } from '../console/interpreter.js';
import { generateClassCode } from '../engine/codegen.js';
import { invokeMethod, invokePolymorphic } from '../engine/dispatch.js';
import { OOPWorld } from '../engine/model.js';
import { OOP_QUESTS } from '../lessons/quests.js';
import { OOP_GLOSSARY, TOUR_STEPS } from '../lessons/tour.js';
import { renderVehicleSVG } from './svg_vehicles.js';

const world = new OOPWorld();
const oopConsole = new OOPConsole(world);

let selectedClass = 'Auto';
let activeLang = 'python';
let lastTrace = [];
let activeInstanceId = null;
const completedQuests = new Set(defaultProgress.getCompleted('oop'));
const revealedHints = new Set();

const TOUR_STORAGE_KEY = 'oop_fahrzeug_tour_enabled';
let tourEnabled = (() => {
  try {
    const saved = localStorage.getItem(TOUR_STORAGE_KEY);
    return saved === null ? true : saved === '1';
  } catch {
    return true;
  }
})();
let tourStepIdx = 0;

const elClassTree = document.getElementById('class-tree');
const elClassCount = document.getElementById('class-count-pill');
const elBlueprint = document.getElementById('blueprint-detail');
const elGarage = document.getElementById('garage-grid');
const elTraceSteps = document.getElementById('trace-steps');
const elTraceStatus = document.getElementById('trace-status');
const elCodeClassName = document.getElementById('code-class-name');
const elCodeMirror = document.getElementById('code-mirror');
const elLangTabs = document.getElementById('lang-tabs');
const elConsoleLog = document.getElementById('console-log');
const elConsoleForm = document.getElementById('console-form');
const elConsoleInput = document.getElementById('console-input');
const elQuests = document.getElementById('quests-list');
const elQuestProgress = document.getElementById('quest-progress');

const btnUndo = document.getElementById('btn-undo');
const btnReset = document.getElementById('btn-reset');
const btnNewClass = document.getElementById('btn-new-class');
const btnTour = document.getElementById('btn-tour');
const btnGlossary = document.getElementById('btn-glossary');
const elColorLegend = document.getElementById('color-legend');
const btnPolyStart = document.getElementById('btn-poly-start');
const btnPolyHonk = document.getElementById('btn-poly-honk');
const btnPolyBrake = document.getElementById('btn-poly-brake');

const elTourBar = document.getElementById('tour-bar');
const elTourStepPill = document.getElementById('tour-step-pill');
const elTourBadge = document.getElementById('tour-badge');
const elTourTitle = document.getElementById('tour-title');
const elTourText = document.getElementById('tour-text');
const elTourWhy = document.getElementById('tour-why');
const btnTourDemo = document.getElementById('tour-demo');
const btnTourPrev = document.getElementById('tour-prev');
const btnTourNext = document.getElementById('tour-next');
const btnTourClose = document.getElementById('tour-close');

const glossModal = document.getElementById('glossary-modal');
const glossGrid = document.getElementById('glossary-grid');
const glossClose = document.getElementById('gloss-close');

const modal = document.getElementById('class-modal');
const modalForm = document.getElementById('class-modal-form');
const mcName = document.getElementById('mc-name');
const mcParent = document.getElementById('mc-parent');
const mcAttrName = document.getElementById('mc-attr-name');
const mcAttrVal = document.getElementById('mc-attr-val');
const mcSound = document.getElementById('mc-sound');
const mcColor = document.getElementById('mc-color');
const mcSuper = document.getElementById('mc-super');
const mcError = document.getElementById('mc-error');
const mcCancel = document.getElementById('mc-cancel');

function logConsole(cmdText, res) {
  const entry = document.createElement('div');
  entry.className = 'con-entry';

  const inp = document.createElement('div');
  inp.className = 'con-in';
  inp.textContent = `>>> ${cmdText}`;
  entry.appendChild(inp);

  if (res.output) {
    const pre = document.createElement('pre');
    pre.className = 'con-out';
    pre.textContent = res.output;
    entry.appendChild(pre);
  }
  if (res.error) {
    const pre = document.createElement('pre');
    pre.className = 'con-err';
    pre.textContent = res.error;
    entry.appendChild(pre);
  }
  if (res.coach) {
    const c = document.createElement('div');
    c.className = 'con-coach';
    c.textContent = `💡 ${res.coach}`;
    entry.appendChild(c);
  }
  elConsoleLog.appendChild(entry);
  elConsoleLog.scrollTop = elConsoleLog.scrollHeight;
}

function renderClassTree() {
  elClassTree.replaceChildren();
  elClassCount.textContent = `${world.classes.size} Klassen`;

  const traceByClass = new Map();
  for (const ev of lastTrace) {
    if (ev.kind === 'hit_override') traceByClass.set(ev.className, 'trace-override');
    else if (ev.kind === 'hit' && traceByClass.get(ev.className) !== 'trace-override') {
      traceByClass.set(ev.className, 'trace-hit');
    } else if (ev.kind === 'miss' && !traceByClass.has(ev.className)) {
      traceByClass.set(ev.className, 'trace-miss');
    }
  }

  // Group children by parent
  const childrenMap = new Map();
  for (const cls of world.classes.values()) {
    const key = cls.parent || '__root__';
    if (!childrenMap.has(key)) childrenMap.set(key, []);
    childrenMap.get(key).push(cls);
  }

  const walk = (cls, depth) => {
    const row = document.createElement('div');
    row.className = 'cls-row';
    row.style.paddingLeft = `${8 + depth * 18}px`;
    if (cls.name === selectedClass) row.classList.add('selected');
    const tClass = traceByClass.get(cls.name);
    if (tClass) row.classList.add(tClass);

    if (depth > 0) {
      const branch = document.createElement('span');
      branch.className = 'muted';
      branch.textContent = '↳';
      row.appendChild(branch);
    }

    const miniWrap = document.createElement('span');
    miniWrap.className = 'cls-mini-svg';
    miniWrap.appendChild(renderVehicleSVG(cls.svgType, {}, true));
    row.appendChild(miniWrap);

    const nm = document.createElement('span');
    nm.className = 'cls-name';
    nm.textContent = cls.name;
    row.appendChild(nm);

    if (cls.isAbstract) {
      const tag = document.createElement('span');
      tag.className = 'cls-abstract-tag';
      tag.textContent = 'abstract';
      row.appendChild(tag);
    } else if (cls.isCustom) {
      const tag = document.createElement('span');
      tag.className = 'cls-custom-tag';
      tag.textContent = 'eigen';
      row.appendChild(tag);
    }

    const buildBtn = document.createElement('button');
    buildBtn.type = 'button';
    buildBtn.className = 'btn btn-mini cls-build-btn';
    buildBtn.textContent = cls.isAbstract ? 'Bauen?' : '+ Bauen';
    buildBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      handleBuildClass(cls.name);
    });
    row.appendChild(buildBtn);

    row.addEventListener('click', () => {
      selectedClass = cls.name;
      renderAll();
    });

    elClassTree.appendChild(row);
    for (const child of childrenMap.get(cls.name) || []) {
      walk(child, depth + 1);
    }
  };

  for (const rootCls of childrenMap.get('__root__') || []) {
    walk(rootCls, 0);
  }
}

function renderBlueprintDetail() {
  elBlueprint.replaceChildren();
  const cls = world.classes.get(selectedClass);
  if (!cls) return;

  const head = document.createElement('div');
  head.className = 'bp-head';
  const title = document.createElement('span');
  title.className = 'bp-title';
  title.textContent = cls.parent
    ? `class ${cls.name} extends ${cls.parent}`
    : `abstract class ${cls.name}`;
  const buildBtn = document.createElement('button');
  buildBtn.type = 'button';
  buildBtn.className = 'btn btn-mini-accent';
  buildBtn.textContent = cls.isAbstract ? 'Versuche zu bauen' : `Instanz von ${cls.name} bauen`;
  buildBtn.addEventListener('click', () => handleBuildClass(cls.name));
  head.append(title, buildBtn);

  const desc = document.createElement('p');
  desc.className = 'bp-desc';
  desc.textContent = cls.description;

  const cols = document.createElement('div');
  cols.className = 'bp-cols';

  // Attributes column
  const colA = document.createElement('div');
  colA.className = 'bp-col';
  const hA = document.createElement('h4');
  hA.textContent = 'Attribute (Daten)';
  colA.appendChild(hA);
  for (const a of world.getEffectiveAttributes(cls.name)) {
    const item = document.createElement('div');
    item.className = `member-item member-${a.originStatus}`;
    const left = document.createElement('span');
    left.textContent = `${a.isPrivate ? '🔒 ' : ''}${a.name} = ${JSON.stringify(a.defaultValue)}`;
    const tag = document.createElement('span');
    tag.className = 'origin-tag';
    tag.textContent =
      a.originStatus === 'private'
        ? `privat (${a.definedIn})`
        : a.originStatus === 'new'
          ? 'neu'
          : a.originStatus === 'override'
            ? 'Standard ⚡'
            : `von ${a.definedIn}`;
    item.append(left, tag);
    colA.appendChild(item);
  }

  // Methods column
  const colM = document.createElement('div');
  colM.className = 'bp-col';
  const hM = document.createElement('h4');
  hM.textContent = 'Methoden (Faehigkeiten)';
  colM.appendChild(hM);
  for (const m of world.getEffectiveMethods(cls.name)) {
    const item = document.createElement('div');
    item.className = `member-item member-${m.originStatus}`;
    const left = document.createElement('span');
    left.textContent = `${m.name}(${m.params.join(', ')})`;
    const tag = document.createElement('span');
    tag.className = 'origin-tag';
    tag.textContent =
      m.originStatus === 'override'
        ? `Override ⚡${m.usesSuper ? ' +super' : ''}`
        : m.originStatus === 'new'
          ? m.isAbstract ? 'abstract' : 'neu'
          : `von ${m.definedIn}`;
    item.title = m.summary;
    item.append(left, tag);
    colM.appendChild(item);
  }

  cols.append(colA, colM);
  elBlueprint.append(head, desc, cols);
}

function renderGarage() {
  elGarage.replaceChildren();
  if (world.instances.size === 0) {
    const empty = document.createElement('div');
    empty.className = 'garage-empty';
    empty.textContent = 'Die Garage ist noch leer! Klicke links neben einer Klasse auf „+ Bauen“ (z. B. Cabrio, Rennauto, Linienbus oder Kipper), um dein erstes echtes Objekt zu erzeugen.';
    elGarage.appendChild(empty);
    return;
  }

  for (const inst of world.instances.values()) {
    const card = document.createElement('div');
    card.className = 'inst-card' + (inst.id === activeInstanceId ? ' active-flash' : '');

    // Header
    const head = document.createElement('div');
    head.className = 'inst-head';
    const left = document.createElement('div');
    const idEl = document.createElement('span');
    idEl.className = 'inst-id';
    idEl.textContent = inst.id;
    const clsEl = document.createElement('span');
    clsEl.className = 'inst-cls';
    clsEl.textContent = ` : ${inst.className}`;
    left.append(idEl, clsEl);

    const rmBtn = document.createElement('button');
    rmBtn.type = 'button';
    rmBtn.className = 'btn btn-mini';
    rmBtn.textContent = '✕';
    rmBtn.title = `${inst.id} aus der Garage entfernen`;
    rmBtn.addEventListener('click', () => {
      world.removeInstance(inst.id);
      renderAll();
    });
    head.append(left, rmBtn);

    // Mini Live Test-Track Lane with dynamic SVG
    const lane = document.createElement('div');
    lane.className = 'track-lane';
    const roadLine = document.createElement('div');
    roadLine.className = 'track-road-line';
    lane.appendChild(roadLine);

    const mover = document.createElement('div');
    mover.className = 'veh-mover';
    mover.style.left = `${Math.max(2, Math.min(44, Math.round(inst.trackPos * 0.5)))}%`;
    mover.appendChild(renderVehicleSVG(inst.svgType, inst.state, false));
    lane.appendChild(mover);

    if (inst.lastSound) {
      const bubble = document.createElement('div');
      bubble.className = 'sound-bubble';
      bubble.textContent = inst.lastSound;
      lane.appendChild(bubble);
    }

    // Live State Pills
    const stats = document.createElement('div');
    stats.className = 'inst-stats';
    for (const [k, v] of Object.entries(inst.state)) {
      if (k === 'farbe') continue;
      const isPriv = inst.privateFields.includes(k);
      const pill = document.createElement('span');
      pill.className = 'stat-pill' + (isPriv ? ' stat-priv' : '');
      pill.textContent = isPriv ? `🔒 ${k}: ${v}%` : `${k}: ${v}`;
      stats.appendChild(pill);
    }

    // Clickable Method Buttons
    const mRow = document.createElement('div');
    mRow.className = 'inst-methods';
    for (const m of world.getEffectiveMethods(inst.className)) {
      if (m.isAbstract) continue;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'm-btn' + (m.originStatus === 'override' ? ' m-btn-override' : '');
      b.textContent = `${m.name}()${m.originStatus === 'override' ? ' ⚡' : ''}`;
      b.title = `${m.summary} (definiert in ${m.definedIn})`;
      b.addEventListener('click', () => handleInvokeMethod(inst.id, m.name));
      mRow.appendChild(b);
    }

    card.addEventListener('click', () => {
      selectedClass = inst.className;
      activeInstanceId = inst.id;
      renderAll();
    });

    card.append(head, lane, stats, mRow);
    elGarage.appendChild(card);
  }
}

function renderTrace() {
  elTraceSteps.replaceChildren();
  if (lastTrace.length === 0) {
    elTraceStatus.textContent = 'Warte auf Methodenaufruf…';
    const p = document.createElement('p');
    p.className = 'muted';
    p.textContent = 'Klicke bei einem Fahrzeug auf eine Methode (z. B. starten(), bremsen() oder hupen()), um den exakten Method-Lookup durch den Stammbaum zu verfolgen!';
    elTraceSteps.appendChild(p);
    return;
  }
  elTraceStatus.textContent = `${lastTrace.length} Schritte verfolgt`;
  for (const ev of lastTrace) {
    const row = document.createElement('div');
    row.className = `trace-row kind-${ev.kind}`;
    row.textContent = `${ev.step}. ${ev.text}`;
    elTraceSteps.appendChild(row);
  }
  elTraceSteps.scrollTop = elTraceSteps.scrollHeight;
}

function renderCodeMirror() {
  elCodeClassName.textContent = selectedClass;
  elCodeMirror.textContent = generateClassCode(world, selectedClass, activeLang);
}

let oopDemoRunning = false;

function renderQuests() {
  if (!oopDemoRunning) {
    let changed = false;
    for (const q of OOP_QUESTS) {
      if (!completedQuests.has(q.id) && q.check(world)) {
        completedQuests.add(q.id);
        changed = true;
        celebrateQuestSolved('oop', q.title, completedQuests.size, OOP_QUESTS.length);
      }
    }
    if (changed) defaultProgress.setCompleted('oop', completedQuests);
  }
  elQuestProgress.textContent = `${completedQuests.size} / ${OOP_QUESTS.length} erledigt`;
  elQuests.replaceChildren();

  for (const q of OOP_QUESTS) {
    const done = completedQuests.has(q.id);
    const card = document.createElement('div');
    card.className = 'quest-card' + (done ? ' done' : '');

    const top = document.createElement('div');
    top.className = 'quest-top';
    const title = document.createElement('span');
    title.className = 'quest-title';
    title.textContent = `${done ? '✅ ' : '⬜ '}${q.title}`;

    const hBtn = document.createElement('button');
    hBtn.type = 'button';
    hBtn.className = 'btn btn-mini';
    hBtn.textContent = revealedHints.has(q.id) ? 'Tipp zu' : 'Tipp';
    hBtn.addEventListener('click', () => {
      if (revealedHints.has(q.id)) revealedHints.delete(q.id);
      else revealedHints.add(q.id);
      renderQuests();
    });
    top.append(title, hBtn);

    const goal = document.createElement('div');
    goal.textContent = q.goal;
    card.append(top, goal);

    if (revealedHints.has(q.id)) {
      const hint = document.createElement('div');
      hint.className = 'quest-hint';
      hint.textContent = `💡 ${q.hint}`;
      card.appendChild(hint);
    }
    elQuests.appendChild(card);
  }
}

function clearSpotlight() {
  for (const el of document.querySelectorAll('.tour-spotlight')) {
    el.classList.remove('tour-spotlight');
  }
}

function setTourEnabled(enabled) {
  tourEnabled = Boolean(enabled);
  try {
    localStorage.setItem(TOUR_STORAGE_KEY, tourEnabled ? '1' : '0');
  } catch {
    // ignore storage restriction
  }
  renderTour();
}

function renderTour() {
  clearSpotlight();
  btnTour.textContent = tourEnabled ? '🎓 Tour: An' : '🎓 Tour: Aus';
  btnTour.classList.toggle('is-off', !tourEnabled);
  elTourBar.hidden = !tourEnabled;
  if (!tourEnabled) return;

  const step = TOUR_STEPS[tourStepIdx] || TOUR_STEPS[0];
  elTourStepPill.textContent = `Schritt ${tourStepIdx + 1} / ${TOUR_STEPS.length}`;
  elTourBadge.textContent = step.badge;
  elTourTitle.textContent = step.title;
  elTourText.textContent = step.explanation;
  elTourWhy.textContent = `💡 ${step.whyItMatters}`;

  btnTourPrev.disabled = tourStepIdx === 0;
  btnTourNext.textContent = tourStepIdx === TOUR_STEPS.length - 1 ? 'Tour abschliessen ✓' : 'Weiter →';

  if (step.demoLabel && step.demoKey) {
    btnTourDemo.hidden = false;
    btnTourDemo.textContent = step.demoLabel;
  } else {
    btnTourDemo.hidden = true;
  }

  if (step.targetSelector) {
    const target = document.querySelector(step.targetSelector);
    if (target) target.classList.add('tour-spotlight');
  }
}

function runTourDemo(demoKey) {
  switch (demoKey) {
    case 'select_auto':
      selectedClass = 'Auto';
      renderAll();
      return;
    case 'try_abstract':
      handleBuildClass('Fahrzeug');
      return;
    case 'demo_two_cabrios': {
      if (!world.instances.has('cabrio_1')) handleBuildClass('Cabrio');
      if (!world.instances.has('cabrio_2')) handleBuildClass('Cabrio');
      const r1 = oopConsole.execute('cabrio_1.farbe = "rot"');
      logConsole('cabrio_1.farbe = "rot"', r1);
      handleInvokeMethod('cabrio_1', 'verdeckUmschalten');
      return;
    }
    case 'demo_inheritance': {
      if (!world.instances.has('rennauto_1')) handleBuildClass('Rennauto');
      handleInvokeMethod('rennauto_1', 'bremsen');
      return;
    }
    case 'demo_override_super': {
      if (!world.instances.has('rennauto_1')) handleBuildClass('Rennauto');
      handleInvokeMethod('rennauto_1', 'starten');
      return;
    }
    case 'demo_encapsulation': {
      const targetId = world.instances.has('rennauto_1')
        ? 'rennauto_1'
        : world.instances.keys().next().value || (handleBuildClass('Auto'), 'auto_1');
      const blocked = oopConsole.execute(`${targetId}._tankstand = 999`);
      logConsole(`${targetId}._tankstand = 999`, blocked);
      const okTank = oopConsole.execute(`${targetId}.tanken(30)`);
      logConsole(`${targetId}.tanken(30)`, okTank);
      if (okTank.trace) lastTrace = okTank.trace;
      renderAll();
      return;
    }
    case 'demo_polymorphism': {
      if (!world.instances.has('rennauto_1')) handleBuildClass('Rennauto');
      if (!world.instances.has('linienbus_1')) handleBuildClass('Linienbus');
      if (!world.instances.has('kipper_1')) handleBuildClass('Kipper');
      handlePolymorphic('starten');
      return;
    }
    default:
      return;
  }
}

function openGlossary(focusId = null) {
  glossGrid.replaceChildren();
  let focusEl = null;
  for (const item of OOP_GLOSSARY) {
    const card = document.createElement('div');
    card.className = 'gloss-card' + (item.id === focusId ? ' gloss-focus' : '');
    const head = document.createElement('div');
    head.className = 'gloss-card-head';
    const term = document.createElement('span');
    term.className = 'gloss-term';
    term.textContent = item.term;
    const badge = document.createElement('span');
    badge.className = 'gloss-badge';
    badge.textContent = item.badge;
    head.append(term, badge);

    const pSimple = document.createElement('p');
    pSimple.textContent = item.simple;
    const pAnalogy = document.createElement('p');
    pAnalogy.className = 'gloss-analogy';
    pAnalogy.textContent = `Alltag: ${item.analogy}`;
    const pApp = document.createElement('p');
    pApp.className = 'gloss-inapp';
    pApp.textContent = `Hier in der App: ${item.inApp}`;

    card.append(head, pSimple, pAnalogy, pApp);
    glossGrid.appendChild(card);
    if (item.id === focusId) focusEl = card;
  }
  glossModal.showModal();
  if (focusEl) focusEl.scrollIntoView({ block: 'center', behavior: 'smooth' });
}

function renderAll() {
  btnUndo.disabled = world.undoStack.length === 0;
  renderClassTree();
  renderBlueprintDetail();
  renderGarage();
  renderTrace();
  renderCodeMirror();
  renderQuests();
  renderTour();
}

function handleBuildClass(className) {
  selectedClass = className;
  const res = world.instantiate(className);
  if (!res.ok) {
    if (res.eventTag) world.eventLog.push(res.eventTag);
    logConsole(`${className}()`, { error: res.error, coach: res.coach });
  } else {
    activeInstanceId = res.instance.id;
    logConsole(`${res.instance.id} = ${className}()`, {
      output: `Neues Objekt ${res.instance.id} in die Garage gestellt!`,
      coach: `Bauplan ${className} bleibt unveraendert – ${res.instance.id} hat seinen eigenen Zustand.`,
    });
  }
  renderAll();
}

function handleInvokeMethod(instId, methodName) {
  const res = invokeMethod(world, instId, methodName, []);
  activeInstanceId = instId;
  lastTrace = res.trace || [];
  const inst = world.instances.get(instId);
  if (inst) selectedClass = inst.className;
  logConsole(`${instId}.${methodName}()`, {
    output: res.ok ? res.message : '',
    error: res.ok ? '' : res.error,
    coach: res.ok && inst && res.definedIn !== inst.className
      ? `Geerbt: ${methodName}() wurde in Elternklasse ${res.definedIn} gefunden!`
      : res.coach || '',
  });
  renderAll();
}

function handlePolymorphic(methodName) {
  if (world.instances.size === 0) {
    logConsole(`alle.${methodName}()`, {
      error: 'Die Garage ist noch leer!',
      coach: 'Baue erst 2–3 verschiedene Fahrzeugtypen (z. B. Rennauto, Linienbus, Kipper).',
    });
    return;
  }
  const results = invokePolymorphic(world, methodName, []);
  lastTrace = results.find((r) => r.trace?.length)?.trace || [];
  const summary = results.map((r) => `[${r.className}] ${r.ok ? r.message : r.error}`).join('\n');
  logConsole(`alle.${methodName}()`, {
    output: summary,
    coach: `Polymorphie live: Alle ${results.length} Fahrzeuge bekamen denselben Befehl "${methodName}()" – jedes reagierte gemaess seiner Klasse!`,
  });
  renderAll();
}

// Event Listeners
elConsoleForm.addEventListener('submit', (ev) => {
  ev.preventDefault();
  const raw = elConsoleInput.value;
  if (!raw.trim()) return;
  const res = oopConsole.execute(raw);
  if (res.clear) {
    elConsoleLog.replaceChildren();
  } else {
    logConsole(raw, res);
  }
  if (res.selectClass) selectedClass = res.selectClass;
  if (res.trace && res.trace.length > 0) lastTrace = res.trace;
  elConsoleInput.value = '';
  renderAll();
});

elLangTabs.addEventListener('click', (ev) => {
  const btn = ev.target.closest('[data-lang]');
  if (!btn) return;
  activeLang = btn.dataset.lang;
  for (const b of elLangTabs.querySelectorAll('.cat-tab')) b.classList.remove('active');
  btn.classList.add('active');
  renderCodeMirror();
});

btnPolyStart.addEventListener('click', () => handlePolymorphic('starten'));
btnPolyHonk.addEventListener('click', () => handlePolymorphic('hupen'));
btnPolyBrake.addEventListener('click', () => handlePolymorphic('bremsen'));

btnTour.addEventListener('click', () => {
  if (!tourEnabled && tourStepIdx >= TOUR_STEPS.length - 1) tourStepIdx = 0;
  setTourEnabled(!tourEnabled);
});
btnTourPrev.addEventListener('click', () => {
  tourStepIdx = Math.max(0, tourStepIdx - 1);
  renderTour();
});
btnTourNext.addEventListener('click', () => {
  if (tourStepIdx >= TOUR_STEPS.length - 1) {
    setTourEnabled(false);
  } else {
    tourStepIdx++;
    renderTour();
  }
});
btnTourClose.addEventListener('click', () => setTourEnabled(false));
btnTourDemo.addEventListener('click', () => {
  const step = TOUR_STEPS[tourStepIdx];
  if (!step?.demoKey) return;
  oopDemoRunning = true;
  try {
    runTourDemo(step.demoKey);
  } finally {
    oopDemoRunning = false;
  }
});

btnGlossary.addEventListener('click', () => openGlossary());
glossClose.addEventListener('click', () => glossModal.close());
elColorLegend.addEventListener('click', (ev) => {
  const btn = ev.target.closest('[data-gloss]');
  if (btn) openGlossary(btn.dataset.gloss);
});

btnUndo.addEventListener('click', () => {
  if (world.undo()) {
    lastTrace = [];
    renderAll();
  }
});

btnReset.addEventListener('click', () => {
  world.reset();
  lastTrace = [];
  selectedClass = 'Auto';
  activeInstanceId = null;
  elConsoleLog.replaceChildren();
  printWelcome();
  renderAll();
});

attachTerminalHistory(elConsoleInput, elConsoleForm);

// Custom Subclass Modal
btnNewClass.addEventListener('click', () => {
  mcParent.replaceChildren();
  for (const cls of world.classes.values()) {
    const opt = document.createElement('option');
    opt.value = cls.name;
    opt.textContent = cls.name;
    if (cls.name === selectedClass) opt.selected = true;
    mcParent.appendChild(opt);
  }
  mcError.textContent = '';
  mcName.value = '';
  mcAttrName.value = '';
  mcAttrVal.value = '';
  mcSound.value = '';
  modal.showModal();
});

mcCancel.addEventListener('click', () => modal.close());

modalForm.addEventListener('submit', (ev) => {
  ev.preventDefault();
  const res = world.defineClass({
    name: mcName.value,
    parent: mcParent.value,
    newAttrName: mcAttrName.value,
    newAttrDefault: mcAttrVal.value,
    overrideStartSound: mcSound.value,
    overrideUsesSuper: mcSuper.checked,
    color: mcColor.value,
  });
  if (!res.ok) {
    mcError.textContent = res.error;
    return;
  }
  selectedClass = res.cls.name;
  logConsole(`class ${res.cls.name} extends ${res.cls.parent}`, {
    output: `Neue Unterklasse "${res.cls.name}" im Stammbaum angelegt!`,
    coach: `Klicke jetzt auf „+ Bauen“ bei ${res.cls.name}, um dein eigenes Fahrzeug auf die Teststrecke zu stellen!`,
  });
  modal.close();
  renderAll();
});

function printWelcome() {
  logConsole('welcome()', {
    output: 'Willkommen in der OOP Fahrzeug-Fabrik!\nLinks siehst du die Bauplaene (Klassen), rechts die gebauten Fahrzeuge (Objekte).',
    coach: 'Starte mit Quest 1 (klicke bei „Fahrzeug“ auf „Bauen?“) oder baue direkt ein Cabrio, Rennauto & Kipper!',
  });
}

window.addEventListener('storage', () => {
  const latest = defaultProgress.getCompleted('oop');
  completedQuests.clear();
  for (const id of latest) completedQuests.add(id);
  renderQuests();
});

const layout = new TrainerLayoutManager('oop');
layout.attachResetButton(document.querySelector('.topbar-actions'));
layout.splitColumns(document.getElementById('oop-workspace'), { id: 'top_cols', defaults: [43, 57], minPx: 250 });
layout.splitColumns(document.getElementById('oop-bottom-dock'), { id: 'dock_cols', defaults: [33, 36, 31], minPx: 200 });
layout.splitRows(document.getElementById('oop-workspace'), document.getElementById('oop-bottom-dock'), {
  id: 'main_dock',
  resizeTarget: 'bottom',
  minTopPx: 220,
  minBottomPx: 140,
});
layout.splitRows(document.getElementById('class-tree'), document.getElementById('blueprint-detail'), {
  id: 'left_bp',
  resizeTarget: 'bottom',
  minTopPx: 120,
  minBottomPx: 95,
});
layout.splitRows(document.getElementById('garage-grid'), document.getElementById('oop-trace-panel'), {
  id: 'right_trace',
  resizeTarget: 'bottom',
  minTopPx: 140,
  minBottomPx: 80,
});
layout.attachMaximize(document.getElementById('oop-right-pane'), document.getElementById('oop-garage-header'));
layout.attachMaximize(document.getElementById('oop-left-pane'), document.getElementById('oop-tree-header'));

mountTheoryMode({
  manifestUrl: 'media/manifest.json',
  practiceSelector: '#oop-workspace, #oop-bottom-dock, body > .ls-splitter-row',
  practiceLabel: '🏭 Praxis (OOP-Fabrik)',
  onModeChange: (m) => {
    if (m === 'theory') {
      layout.unmaximize();
      document.querySelectorAll('.tour-spotlight').forEach((el) => el.classList.remove('tour-spotlight'));
    } else {
      renderTour();
    }
  },
});

printWelcome();
renderAll();
