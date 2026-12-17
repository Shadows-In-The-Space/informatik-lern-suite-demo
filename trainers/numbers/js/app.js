/**
 * Main UI Controller for Zahlensysteme & Datengrößen-Trainer.
 * Pure DOM manipulation (zero innerHTML, zero eval), 4 interactive labs,
 * Live Calculation Log, 8 IHK Quests, Guided Tour, Glossary, LayoutManager & Theory Mode.
 */

import { defaultProgress } from '../../../shared/quest_tracker.js';
import { GuidedTour } from '../../../shared/tour_engine.js';
import { bindGlossaryModal } from '../../../shared/glossary.js';
import { TrainerLayoutManager } from '../../../shared/layout_manager.js';
import { mountTheoryMode } from '../../../shared/theory_view.js';
import { celebrateQuestSolved, onEnter } from '../../../shared/suite_ux.js';
import {
  BIT_WEIGHTS_8,
  SIZE_UNITS,
  SPEED_UNITS,
  computeBitLogic,
  createInitialNumbersState,
  formatBases,
  inspectUtf8Text,
  stepNumbersState,
} from './numbers_engine.js';
import {
  NUMBERS_GLOSSARY,
  NUMBERS_QUESTS,
  NUMBERS_TOUR_STEPS,
} from './numbers_content.js';

let state = createInitialNumbersState();
let lastError = '';
const completedQuests = new Set(defaultProgress.getCompleted('numbers'));
const revealedHints = new Set();

const elTabs = document.getElementById('num-tabs');
const elStageTitle = document.getElementById('stage-title');
const elStagePill = document.getElementById('stage-pill');
const elBanner = document.getElementById('eli-banner');
const elStageBody = document.getElementById('stage-body');
const elLog = document.getElementById('num-log');
const elQuests = document.getElementById('quests-list');
const elQuestProgress = document.getElementById('quest-progress');
const btnClearLog = document.getElementById('btn-clear-log');
const btnReset = document.getElementById('btn-reset');

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function addLog(text, kind = 'info') {
  const entry = el('div', `log-entry ${kind}`, text);
  elLog.appendChild(entry);
  elLog.scrollTop = elLog.scrollHeight;
}

function makeCard(title, pillText, desc) {
  const card = el('div', 'lab-card');
  const h3 = el('h3');
  h3.appendChild(document.createTextNode(title));
  if (pillText) h3.appendChild(el('span', 'pill', pillText));
  card.appendChild(h3);
  if (desc) card.appendChild(el('p', 'lab-desc', desc));
  return card;
}

function dispatch(action, logMsg = null, logKind = 'info') {
  const prevEvents = state.events.slice();
  const res = stepNumbersState(state, action);
  state = res.state;
  if (typeof tour !== 'undefined' && tour.isDemoRunning()) {
    state.events = prevEvents;
  }
  lastError = res.error || '';
  if (res.error) addLog(`❌ ${res.error}`, 'err');
  else if (logMsg) addLog(logMsg, logKind);
  renderQuests();
  renderActiveTab();
}

function renderSwitchesTab() {
  const fmt = formatBases(state.value);
  elStageTitle.textContent = '💡 1. 8-Bit-Lichtschalter & Zahlensysteme';
  elStagePill.textContent = `Dez ${fmt.dec} · Bin ${fmt.bin} · Hex 0x${fmt.hex} · Okt ${fmt.oct}`;
  elBanner.textContent = `🔩 Alltagsbild: In der Kiste liegen immer exakt ${fmt.dec} Schrauben – egal ob auf dem Etikett „${fmt.dec}“ (Dez), „${fmt.bin}₂“ (Bin), „${fmt.hex}₁₆“ (Hex) oder „${fmt.oct}₈“ (Okt) steht!`;
  elStageBody.replaceChildren();

  // 1A: 8-bit light switches
  const swCard = makeCard(
    '8-Bit-Lichtschalter-Tafel (1 Byte = 8 Bit = 0 bis 255)',
    fmt.fitsIn8Bit ? fmt.decSumFormula : `16-Bit-Wert (${fmt.dec}) – Schalter zeigen unteres Byte`,
    'Klicke einzelne Schalter an oder aus: Jeder Schalter steht für eine Zweierpotenz (128, 64, 32, 16, 8, 4, 2, 1).'
  );

  const grid = el('div', 'switches-grid');
  BIT_WEIGHTS_8.forEach((weight, idx) => {
    const isOn = fmt.bin8[idx] === '1';
    const btn = el('button', `bit-switch ${isOn ? 'is-on' : ''}`);
    btn.type = 'button';
    btn.append(
      el('span', 'sw-bulb', isOn ? '💡' : '⚫'),
      el('span', 'sw-bit', isOn ? '1' : '0'),
      el('span', 'sw-weight', String(weight))
    );
    btn.addEventListener('click', () => {
      const nextVal = (state.value & 0xff00) | ((state.value & 0xff) ^ weight);
      dispatch({ type: 'TOGGLE_BIT', index: idx }, `💡 Schalter ${weight} umgeschaltet → neuer Wert: ${nextVal}`, 'info');
    });
    grid.appendChild(btn);
  });
  swCard.appendChild(grid);

  const quickRow = el('div', 'ctrl-row');
  for (const [lbl, val] of [['0 (Alle aus)', '0'], ['26 (Schrauben)', '26'], ['42', '42'], ['192 (IPv4)', '192'], ['255 (Alle an / FF)', '255']]) {
    const b = el('button', 'btn btn-mini', lbl);
    b.type = 'button';
    b.addEventListener('click', () => dispatch({ type: 'SET_VALUE_BASE', base: 10, raw: val }, `🔢 Wert auf ${val} gesetzt.`, 'info'));
    quickRow.appendChild(b);
  }
  swCard.appendChild(quickRow);
  elStageBody.appendChild(swCard);

  // 1B: 4 synchronized base inputs
  const baseCard = makeCard(
    'Direkte Umrechnung (Dezimal ↔ Binär ↔ Hexadezimal ↔ Oktal)',
    'Live synchronisiert',
    'Tippe in einem beliebigen System eine Zahl ein (0 bis 65.535) – alle anderen Anzeigen aktualisieren sich sofort.'
  );
  const bGrid = el('div', 'bases-grid');
  const fields = [
    { base: 10, lbl: 'Dezimal (Basis 10 · Alltag)', val: fmt.dec, btn: 'Aus Dez' },
    { base: 2, lbl: 'Binär (Basis 2 · Computer)', val: fmt.binPadded, btn: 'Aus Bin' },
    { base: 16, lbl: 'Hexadezimal (Basis 16 · 0–9, A–F)', val: fmt.hex, btn: 'Aus Hex' },
    { base: 8, lbl: 'Oktal (Basis 8 · z. B. chmod)', val: fmt.oct, btn: 'Aus Okt' },
  ];
  for (const f of fields) {
    const box = el('div', 'base-box');
    box.appendChild(el('div', 'base-lbl', f.lbl));
    const row = el('div', 'ctrl-row');
    const inp = document.createElement('input');
    inp.className = 'n-input';
    inp.style.flex = '1';
    inp.value = f.val;
    const btn = el('button', 'btn btn-primary btn-mini', f.btn);
    btn.type = 'button';
    const applyBase = () => {
      dispatch({ type: 'SET_VALUE_BASE', base: f.base, raw: inp.value }, `🔄 Basis ${f.base} ("${inp.value}") umgerechnet.`, 'ok');
    };
    btn.addEventListener('click', applyBase);
    onEnter(inp, applyBase);
    row.append(inp, btn);
    box.appendChild(row);
    bGrid.appendChild(box);
  }
  baseCard.appendChild(bGrid);
  if (lastError) baseCard.appendChild(el('div', 'notice-box err', `❌ ${lastError}`));

  // 4-bit Nibble trick
  const nibRow = el('div', 'nibble-row');
  nibRow.appendChild(el('span', 'lab-desc', '4-Bit-Trick (je 4 Bits = 1 Hex-Ziffer):'));
  for (const nb of fmt.nibbles) {
    nibRow.appendChild(el('span', 'nibble-pill', `${nb.bits}₂ → ${nb.hex}₁₆`));
  }
  baseCard.appendChild(nibRow);
  elStageBody.appendChild(baseCard);
}

function renderLogicTab() {
  const res = computeBitLogic(state.logicA, state.logicB, state.logicOp);
  elStageTitle.textContent = '⚙️ 2. Bit-Logik-Werkstatt (AND · OR · XOR · NOT)';
  elStagePill.textContent = `${state.logicA} ${state.logicOp} ${state.logicOp === 'NOT' ? '' : state.logicB} = ${res.result}`;
  elBanner.textContent = '🧩 Praxis-Brücke: Bitweises AND steckt in jeder IPv4-Subnetzmaske und in Linux umask – XOR bildet die Basis symmetrischer Verschlüsselung!';
  elStageBody.replaceChildren();

  const card = makeCard(
    'Zwei Bytes bitweise verknüpfen',
    `Ergebnis: ${res.result} (0x${res.resHex})`,
    'Wähle zwei Werte (0–255) und eine Operation – oder lade ein Praxis-Beispiel aus Netzwerk / Linux.'
  );

  const row = el('div', 'ctrl-row');
  const inpA = document.createElement('input');
  inpA.className = 'n-input';
  inpA.type = 'number';
  inpA.min = '0';
  inpA.max = '255';
  inpA.style.width = '76px';
  inpA.value = String(state.logicA);

  const inpB = document.createElement('input');
  inpB.className = 'n-input';
  inpB.type = 'number';
  inpB.min = '0';
  inpB.max = '255';
  inpB.style.width = '76px';
  inpB.value = String(state.logicB);

  const runCurrentLogic = () => {
    dispatch(
      { type: 'SET_LOGIC', a: inpA.value.trim(), b: inpB.value.trim(), op: state.logicOp },
      `⚙️ ${inpA.value.trim()} ${state.logicOp} ${state.logicOp === 'NOT' ? '' : inpB.value.trim()} berechnet.`,
      'ok'
    );
  };
  onEnter(inpA, runCurrentLogic);
  onEnter(inpB, runCurrentLogic);

  row.append(document.createTextNode('A (0–255):'), inpA, document.createTextNode('B (0–255):'), inpB);
  for (const op of ['AND', 'OR', 'XOR', 'NOT']) {
    const b = el('button', op === state.logicOp ? 'btn btn-primary btn-mini' : 'btn btn-mini', op);
    b.type = 'button';
    b.addEventListener('click', () => {
      dispatch(
        { type: 'SET_LOGIC', a: inpA.value.trim(), b: inpB.value.trim(), op },
        `⚙️ ${inpA.value.trim()} ${op} ${op === 'NOT' ? '' : inpB.value.trim()} berechnet.`,
        'ok'
      );
    });
    row.appendChild(b);
  }
  card.appendChild(row);

  const pRow = el('div', 'ctrl-row');
  pRow.appendChild(document.createTextNode('Praxis-Beispiele:'));
  const presets = [
    ['🌐 Subnetz-Maske (192 AND 224)', 192, 224, 'AND'],
    ['🔒 Linux umask (rwx 7 AND NOT 2 = 5)', 7, 5, 'AND'],
    ['🔐 Krypto XOR-Schlüssel (65 XOR 42)', 65, 42, 'XOR'],
    ['🔁 XOR zurück (107 XOR 42 = 65!)', 107, 42, 'XOR'],
  ];
  for (const [lbl, a, b, op] of presets) {
    const btn = el('button', 'btn btn-mini', lbl);
    btn.type = 'button';
    btn.addEventListener('click', () => dispatch({ type: 'SET_LOGIC', a, b, op }, `⚙️ Beispiel: ${lbl}`, 'info'));
    pRow.appendChild(btn);
  }
  card.appendChild(pRow);

  const tbl = el('div', 'logic-table');
  const mkLine = (label, bin, decHex, cls = '') => {
    const l = el('div', `logic-line ${cls}`);
    l.append(el('span', '', label), el('span', '', bin), el('span', '', decHex));
    return l;
  };
  tbl.appendChild(mkLine('Wert A:', res.aBin, `Dez ${String(res.a).padStart(3, ' ')} · 0x${res.aHex}`));
  if (res.op !== 'NOT') {
    tbl.appendChild(mkLine(`${res.op}  B:`, res.bBin, `Dez ${String(res.b).padStart(3, ' ')} · 0x${res.bHex}`));
  }
  tbl.appendChild(mkLine('Ergebnis:', res.resBin, `Dez ${String(res.result).padStart(3, ' ')} · 0x${res.resHex}`, 'res'));
  card.appendChild(tbl);
  card.appendChild(el('div', 'notice-box ok', `💡 ${res.explain}`));
  elStageBody.appendChild(card);
}

function renderUtf8Tab() {
  const info = inspectUtf8Text(state.utf8Text);
  elStageTitle.textContent = '🔤 3. Zeichencodierung: ASCII (1 Byte) vs. UTF-8 (1–4 Bytes)';
  elStagePill.textContent = `${info.charCount} Zeichen = ${info.totalBytes} Bytes`;
  elBanner.textContent = '🔤 Warum Umlaute mehr Platz brauchen: Klassische ASCII-Zeichen (A–Z, 0–9) belegen genau 1 Byte. Deutsche Umlaute (ä, ö, ü) belegen in UTF-8 zwei Bytes, das €-Zeichen drei und Emojis vier Bytes!';
  elStageBody.replaceChildren();

  const card = makeCard(
    'Text Byte für Byte untersuchen',
    `${info.asciiCount} ASCII (1 B) · ${info.multiByteCount} Mehrbyte-Zeichen`,
    'Gib beliebigen Text mit Buchstaben, Umlauten, € oder Emojis ein.'
  );
  const row = el('div', 'ctrl-row');
  const inp = document.createElement('input');
  inp.className = 'n-input';
  inp.style.flex = '1';
  inp.style.minWidth = '200px';
  inp.value = state.utf8Text;
  const btn = el('button', 'btn btn-primary btn-mini', '🔍 Bytes analysieren');
  btn.type = 'button';
  const runUtf8 = () => {
    dispatch({ type: 'SET_UTF8', text: inp.value }, `🔤 UTF-8 analysiert: "${inp.value}"`, 'ok');
  };
  btn.addEventListener('click', runUtf8);
  onEnter(inp, runUtf8);
  row.append(inp, btn);
  card.appendChild(row);

  const qRow = el('div', 'ctrl-row');
  for (const sample of ['ABC', 'Hallo ä€', 'Büro 100€ 🚀', 'chmod 755']) {
    const b = el('button', 'btn btn-mini', sample);
    b.type = 'button';
    b.addEventListener('click', () => dispatch({ type: 'SET_UTF8', text: sample }, `🔤 Beispiel "${sample}" geladen.`, 'info'));
    qRow.appendChild(b);
  }
  card.appendChild(qRow);

  const cards = el('div', 'utf8-cards');
  for (const c of info.chars) {
    const cc = el('div', `char-card ${c.byteCount > 1 ? 'multi' : ''}`);
    cc.append(
      el('div', 'char-big', c.char === ' ' ? '␣ (Leer)' : c.char),
      el('div', '', `${c.codePoint} · ${c.isAscii ? 'ASCII (1 Byte)' : `UTF-8 (${c.byteCount} Bytes)`}`),
      el('div', 'char-mono', `Hex: ${c.hexBytes.join(' ')}`),
      el('div', 'char-mono', `Bin: ${c.binBytes[0]}${c.binBytes.length > 1 ? ' …' : ''}`)
    );
    cards.appendChild(cc);
  }
  card.appendChild(cards);
  elStageBody.appendChild(card);
}

function renderSizeTab() {
  const res = state.lastTransfer;
  elStageTitle.textContent = '📦 4. Datengrößen (KB vs. KiB) & Übertragungszeit';
  elStagePill.textContent = res.ok ? `${Number(res.seconds.toFixed(4))} s` : 'Eingabe prüfen';
  elBanner.textContent = '📏 IHK-Prüfungs-Klassiker: 1 KB = 1.000 Byte, 1 KiB = 1.024 Byte – und 1 Byte = 8 Bit! Vergiss niemals den Faktor 8 zwischen Mbit/s und MB/s!';
  elStageBody.replaceChildren();

  const card = makeCard(
    'Größe & Übertragungszeit berechnen',
    `${state.sizeAmount} ${state.sizeUnit} @ ${state.speedAmount} ${state.speedUnit}`,
    'Wähle eine Dateigröße (SI 1000er oder IEC 1024er) und eine Leitungsgeschwindigkeit.'
  );

  const row = el('div', 'ctrl-row');
  const inpAmt = document.createElement('input');
  inpAmt.className = 'n-input';
  inpAmt.type = 'number';
  inpAmt.step = 'any';
  inpAmt.style.width = '88px';
  inpAmt.value = String(state.sizeAmount);

  const selSize = document.createElement('select');
  selSize.className = 'n-select';
  for (const [k, u] of Object.entries(SIZE_UNITS)) {
    const o = el('option', '', u.label);
    o.value = k;
    if (k === state.sizeUnit) o.selected = true;
    selSize.appendChild(o);
  }

  const inpSpd = document.createElement('input');
  inpSpd.className = 'n-input';
  inpSpd.type = 'number';
  inpSpd.step = 'any';
  inpSpd.style.width = '88px';
  inpSpd.value = String(state.speedAmount);

  const selSpd = document.createElement('select');
  selSpd.className = 'n-select';
  for (const [k, u] of Object.entries(SPEED_UNITS)) {
    const o = el('option', '', u.label);
    o.value = k;
    if (k === state.speedUnit) o.selected = true;
    selSpd.appendChild(o);
  }

  const btnCalc = el('button', 'btn btn-primary btn-mini', '🧮 Berechnen');
  btnCalc.type = 'button';
  const runTransfer = () => {
    dispatch(
      {
        type: 'CALC_TRANSFER',
        amount: inpAmt.value.trim(),
        sizeUnit: selSize.value,
        speed: inpSpd.value.trim(),
        speedUnit: selSpd.value,
      },
      `📦 Berechnet: ${inpAmt.value.trim()} ${selSize.value} bei ${inpSpd.value.trim()} ${selSpd.value}`,
      'ok'
    );
  };
  btnCalc.addEventListener('click', runTransfer);
  onEnter(inpAmt, runTransfer);
  onEnter(inpSpd, runTransfer);
  row.append(document.createTextNode('Menge:'), inpAmt, selSize, document.createTextNode('bei'), inpSpd, selSpd, btnCalc);
  card.appendChild(row);

  const pRow = el('div', 'ctrl-row');
  pRow.appendChild(document.createTextNode('IHK-Beispiele:'));
  const presets = [
    ['1 KiB @ 8 kbit/s (= 1,024 s)', 1, 'KiB', 8, 'kbit/s'],
    ['1 TB Festplatte (SI vs. GiB)', 1, 'TB', 1, 'Gbit/s'],
    ['500 MB @ 100 Mbit/s (= 40 s)', 500, 'MB', 100, 'Mbit/s'],
    ['4 GiB ISO @ 50 Mbit/s', 4, 'GiB', 50, 'Mbit/s'],
  ];
  for (const [lbl, a, su, sp, spu] of presets) {
    const b = el('button', 'btn btn-mini', lbl);
    b.type = 'button';
    b.addEventListener('click', () => {
      dispatch({ type: 'CALC_TRANSFER', amount: a, sizeUnit: su, speed: sp, speedUnit: spu }, `📦 Beispiel: ${lbl}`, 'info');
    });
    pRow.appendChild(b);
  }
  card.appendChild(pRow);
  if (lastError) card.appendChild(el('div', 'notice-box err', `❌ ${lastError}`));

  if (res.ok) {
    card.appendChild(el('div', 'notice-box ok', res.steps.join('\n')));

    const convGrid = el('div', 'stat-grid');
    const c = res.conversions;
    const fmtNum = (n) => (n >= 100 ? n.toLocaleString('de-DE', { maximumFractionDigits: 2 }) : n.toLocaleString('de-DE', { maximumFractionDigits: 4 }));
    for (const [k, v] of [
      ['Bytes gesamt', fmtNum(c.B)],
      ['KB (1000er)', fmtNum(c.KB)],
      ['KiB (1024er)', fmtNum(c.KiB)],
      ['MB (1000er)', fmtNum(c.MB)],
      ['MiB (1024er)', fmtNum(c.MiB)],
      ['GB (1000er)', fmtNum(c.GB)],
      ['GiB (1024er)', fmtNum(c.GiB)],
    ]) {
      const box = el('div', 'stat-box');
      box.append(el('div', 'stat-lbl', k), el('div', 'stat-val', v));
      convGrid.appendChild(box);
    }
    card.appendChild(convGrid);
  }
  elStageBody.appendChild(card);
}

function renderActiveTab() {
  for (const b of elTabs.querySelectorAll('[data-tab]')) {
    b.classList.toggle('active', b.dataset.tab === state.activeTab);
  }
  if (state.activeTab === 'switches') renderSwitchesTab();
  else if (state.activeTab === 'logic') renderLogicTab();
  else if (state.activeTab === 'utf8') renderUtf8Tab();
  else if (state.activeTab === 'size') renderSizeTab();
}

function renderQuests({ syncFromState = true } = {}) {
  if (syncFromState && !(typeof tour !== 'undefined' && tour.isDemoRunning())) {
    let changed = false;
    for (const q of NUMBERS_QUESTS) {
      if (!completedQuests.has(q.id) && q.check(state)) {
        completedQuests.add(q.id);
        changed = true;
        addLog(`🎉 Quest gelöst: ${q.title}`, 'ok');
        celebrateQuestSolved('numbers', q.title, completedQuests.size, NUMBERS_QUESTS.length);
      }
    }
    if (changed) defaultProgress.setCompleted('numbers', completedQuests);
  }

  elQuestProgress.textContent = `${completedQuests.size} / ${NUMBERS_QUESTS.length} erledigt`;
  elQuests.replaceChildren();
  for (const q of NUMBERS_QUESTS) {
    const done = completedQuests.has(q.id);
    const card = el('div', `quest-card ${done ? 'done' : ''}`);
    const head = el('div', 'quest-head');
    head.append(el('strong', '', `${done ? '✅ ' : '⬜ '}${q.title}`));
    const btnHint = el('button', 'btn btn-mini', revealedHints.has(q.id) ? 'Tipp aus' : '💡 Tipp');
    btnHint.type = 'button';
    btnHint.addEventListener('click', () => {
      if (revealedHints.has(q.id)) revealedHints.delete(q.id);
      else revealedHints.add(q.id);
      renderQuests({ syncFromState: false });
    });
    head.appendChild(btnHint);
    card.append(head, el('p', 'quest-desc', q.desc));
    if (revealedHints.has(q.id)) card.appendChild(el('p', 'quest-hint', `💡 ${q.hint}`));
    elQuests.appendChild(card);
  }
}

elTabs.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-tab]');
  if (!b) return;
  dispatch({ type: 'SET_TAB', tab: b.dataset.tab });
});

btnClearLog.addEventListener('click', () => elLog.replaceChildren());
btnReset.addEventListener('click', () => {
  state = createInitialNumbersState();
  lastError = '';
  elLog.replaceChildren();
  addLog('↺ Zahlensysteme-Trainer zurückgesetzt (Startwert: 26 Schrauben).', 'info');
  renderActiveTab();
  renderQuests({ syncFromState: false });
});

const tour = new GuidedTour({
  storageKey: 'lern_suite_numbers_tour_v1',
  steps: NUMBERS_TOUR_STEPS,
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
    if (key === 'demo_switches') {
      dispatch({ type: 'SET_TAB', tab: 'switches' });
      dispatch({ type: 'SET_VALUE_BASE', base: 10, raw: '42' }, '🎓 Demo: 42 = 32 + 8 + 2', 'info');
    } else if (key === 'demo_hex_ff') {
      dispatch({ type: 'SET_TAB', tab: 'switches' });
      dispatch({ type: 'SET_VALUE_BASE', base: 16, raw: 'FF' }, '🎓 Demo: 0xFF = 255 = 1111 1111', 'info');
    } else if (key === 'demo_logic') {
      dispatch({ type: 'SET_TAB', tab: 'logic' });
      dispatch({ type: 'SET_LOGIC', a: 192, b: 224, op: 'AND' });
    } else if (key === 'demo_utf8') {
      dispatch({ type: 'SET_TAB', tab: 'utf8' });
      dispatch({ type: 'SET_UTF8', text: 'Büro 100€ 🚀' });
    } else if (key === 'demo_transfer') {
      dispatch({ type: 'SET_TAB', tab: 'size' });
      dispatch({ type: 'CALC_TRANSFER', amount: 1, sizeUnit: 'KiB', speed: 8, speedUnit: 'kbit/s' });
    }
  },
});

bindGlossaryModal({
  entries: NUMBERS_GLOSSARY,
  modalEl: document.getElementById('glossary-modal'),
  gridEl: document.getElementById('glossary-grid'),
  openBtn: document.getElementById('btn-glossary'),
  closeBtn: document.getElementById('gloss-close'),
});

const layout = new TrainerLayoutManager('numbers');
layout.attachResetButton(document.querySelector('.topbar-actions'));
layout.splitColumns(document.getElementById('num-main'), { id: 'cols', defaults: [64, 36], minPx: 260 });
layout.splitRows(document.getElementById('num-log-panel'), document.getElementById('num-quests-panel'), {
  id: 'right_quests',
  resizeTarget: 'bottom',
  minTopPx: 120,
  minBottomPx: 110,
});
layout.attachMaximize(document.getElementById('num-stage'), document.getElementById('stage-header'));

mountTheoryMode({
  manifestUrl: 'media/manifest.json',
  practiceSelector: '#num-tabs, #num-main',
  practiceLabel: '💡 Praxis (Zahlen- & Daten-Labor)',
  onModeChange: (m) => {
    if (m === 'theory') {
      layout.unmaximize();
      document.querySelectorAll('.tour-spotlight').forEach((node) => node.classList.remove('tour-spotlight'));
    } else {
      tour.render();
    }
  },
});

window.addEventListener('storage', () => {
  const latest = defaultProgress.getCompleted('numbers');
  completedQuests.clear();
  for (const id of latest) completedQuests.add(id);
  renderQuests({ syncFromState: false });
});

addLog('🔢 Willkommen! Eine Lagermenge (26 Schrauben) hat 4 Anzeigen: 26 (Dez) = 00011010 (Bin) = 1A (Hex) = 32 (Okt).', 'info');
renderActiveTab();
renderQuests({ syncFromState: false });
tour.render();
