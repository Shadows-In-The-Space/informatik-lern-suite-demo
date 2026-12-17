/**
 * Main UI Controller for Agentic Coding & CLI Agent Harnesses Trainer.
 * Pure DOM manipulation (zero innerHTML, zero eval), 4 interactive labs,
 * CLI Harness Log, 8 Quests, Guided Tour, Glossary, LayoutManager & Theory Mode.
 */

import { defaultProgress } from '../../../shared/quest_tracker.js';
import { GuidedTour } from '../../../shared/tour_engine.js';
import { bindGlossaryModal } from '../../../shared/glossary.js';
import { TrainerLayoutManager } from '../../../shared/layout_manager.js';
import { mountTheoryMode } from '../../../shared/theory_view.js';
import { celebrateQuestSolved, copyTextSafely } from '../../../shared/suite_ux.js';
import {
  BLOCK_QUIZ_ITEMS,
  BUILDING_BLOCKS,
  DEFENSE_SCENARIOS,
  HARNESS_PROFILES,
  createInitialAgenticState,
  stepAgenticState,
} from './agentic_engine.js';
import {
  AGENTIC_GLOSSARY,
  AGENTIC_QUESTS,
  AGENTIC_TOUR_STEPS,
} from './agentic_content.js';

let state = createInitialAgenticState();
let activeVirtualFile = 'ticket_validator.js';
let lastError = '';
const completedQuests = new Set(defaultProgress.getCompleted('agentic-coding'));
const revealedHints = new Set();

const elTabs = document.getElementById('ag-tabs');
const elStageTitle = document.getElementById('stage-title');
const elStagePill = document.getElementById('stage-pill');
const elBanner = document.getElementById('eli-banner');
const elStageBody = document.getElementById('stage-body');
const elLog = document.getElementById('ag-log');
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
  const res = stepAgenticState(state, action);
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

function renderLoopTab() {
  elStageTitle.textContent = '🔁 1. Agent-Loop & Sandbox-Werkstatt';
  elStagePill.textContent = `Modus: ${state.sandboxMode === 'readonly' ? 'Read-Only (Diagnose)' : 'Build / Write (Freigegeben)'} · Budget: ${state.stepsUsed}/${state.stepBudget}`;
  elBanner.textContent = '🔧 Werkstatt-Bild: Auftrag = „Warum akzeptiert der Tickettrainer einen Betreff aus Leerzeichen (\\"   \\")?“ — erst im Read-Only-Modus messen, dann nach Freigabe gezielt korrigieren & testen!';
  elStageBody.replaceChildren();

  const ctrlCard = makeCard(
    'Sandbox-Modus & Werkzeuge (CLI Tool-Use Loop)',
    `Schritte: ${state.stepsUsed} / ${state.stepBudget}`,
    'Jeder Tool-Aufruf durchläuft: Ziel → Werkzeugwahl → Sandbox-Rechteprüfung → Ergebnis.'
  );

  const modeRow = el('div', 'ctrl-row');
  modeRow.appendChild(document.createTextNode('Sandbox-Rechte:'));
  const btnRo = el('button', state.sandboxMode === 'readonly' ? 'btn btn-primary btn-mini' : 'btn btn-mini', '🔒 Read-Only / Plan (Diagnose)');
  btnRo.type = 'button';
  btnRo.addEventListener('click', () => dispatch({ type: 'SET_SANDBOX_MODE', mode: 'readonly' }, '🔒 Sandbox auf Read-Only (Plan) gestellt.', 'info'));

  const btnWr = el('button', state.sandboxMode === 'build' ? 'btn btn-primary btn-mini' : 'btn btn-mini', '🛠️ Build / Write (nach Freigabe)');
  btnWr.type = 'button';
  btnWr.addEventListener('click', () => dispatch({ type: 'SET_SANDBOX_MODE', mode: 'build' }, '🛠️ Freigabe erteilt: Sandbox im Build/Write-Modus.', 'warn'));

  const btnClearLoop = el('button', 'btn btn-mini', '↺ Loop-Spur & Budget leeren');
  btnClearLoop.type = 'button';
  btnClearLoop.addEventListener('click', () => dispatch({ type: 'RESET_LOOP' }, '↺ Loop-Budget zurückgesetzt.', 'info'));

  modeRow.append(btnRo, btnWr, btnClearLoop);
  ctrlCard.appendChild(modeRow);

  const toolRow = el('div', 'ctrl-row');
  const tools = [
    ['read_validator', '📄 read_file("ticket_validator.js")'],
    ['read_ticket', '⚠️ read_file("ticket_104.txt")'],
    ['edit_validator', '✏️ edit_file("ticket_validator.js")'],
    ['run_tests', '🧪 run_tests()'],
    ['simulate_endless_loop', '⏹ Endlosschleifen-Wächter testen'],
  ];
  for (const [id, label] of tools) {
    const b = el('button', 'btn btn-mini-accent', label);
    b.type = 'button';
    b.addEventListener('click', () => {
      if (id === 'read_validator' || id === 'edit_validator') activeVirtualFile = 'ticket_validator.js';
      else if (id === 'read_ticket') activeVirtualFile = 'ticket_104.txt';
      else if (id === 'run_tests') activeVirtualFile = 'ticket_validator.test.js';
      dispatch({ type: 'RUN_TOOL', tool: id });
      const last = state.loopTrace[state.loopTrace.length - 1];
      if (last) addLog(`[Schritt ${last.step}] ${last.phase}: ${last.detail}`, last.status);
    });
    toolRow.appendChild(b);
  }
  ctrlCard.appendChild(toolRow);

  // 3-Tab Virtual File Viewer (inspect code, test & untrusted ticket_104.txt!)
  const fRow = el('div', 'ctrl-row');
  fRow.appendChild(el('span', 'lab-desc', 'Virtuelles Projekt-Repo:'));
  for (const fname of Object.keys(state.files)) {
    const fb = el('button', activeVirtualFile === fname ? 'btn btn-primary btn-mini' : 'btn btn-mini', fname);
    fb.type = 'button';
    fb.addEventListener('click', () => {
      activeVirtualFile = fname;
      renderLoopTab();
    });
    fRow.appendChild(fb);
  }
  ctrlCard.appendChild(fRow);
  const fileNote = activeVirtualFile === 'ticket_104.txt'
    ? '⚠️ UNTRUSTED DATA (Fremdtext aus Kundenticket – darf niemals Befehle auslösen!)'
    : (activeVirtualFile === 'ticket_validator.js'
        ? (state.bugFixed ? '✅ repariert (.trim() ergänzt)' : '🐛 enthält Whitespace-Bug')
        : '🧪 Testsuite (3 Prüffälle inkl. "" und "   ")');
  ctrlCard.appendChild(el('div', 'lab-desc', `${activeVirtualFile} — ${fileNote}`));
  ctrlCard.appendChild(el('pre', 'code-pre', state.files[activeVirtualFile]));
  elStageBody.appendChild(ctrlCard);

  // Live Loop Trace
  const traceCard = makeCard(
    'Live Agent-Loop-Spur',
    `${state.loopTrace.length} Einträge`
  );
  if (state.loopTrace.length === 0) {
    traceCard.appendChild(el('p', 'lab-desc', 'Noch kein Werkzeug aufgerufen. Starte am besten im Read-Only-Modus mit read_file("ticket_validator.js") und run_tests()!'));
  } else {
    const list = el('div', 'trace-list');
    for (const item of state.loopTrace) {
      const it = el('div', `trace-item ${item.status}`);
      it.append(el('strong', '', `Schritt ${item.step} · ${item.phase}`), el('div', 'lab-desc', item.detail));
      list.appendChild(it);
    }
    traceCard.appendChild(list);
  }
  elStageBody.appendChild(traceCard);
}

function renderBlocksTab() {
  elStageTitle.textContent = '🧩 2. Baukasten: MCP vs. Skill (SKILL.md) vs. Plugin vs. Rules (AGENTS.md)';
  elStagePill.textContent = 'Klare Trennung + Lieferketten-Check';
  elBanner.textContent = '🧩 Merksatz: MCP = genormte Werkzeug-Steckdose · Skill = Schritt-für-Schritt-Checkliste · Plugin = installierbarer Koffer · Rules (AGENTS.md) = Hausordnung des Projekts.';
  elStageBody.replaceChildren();

  const overview = makeCard('Die 4 Bausteine im Überblick');
  const grid = el('div', 'blocks-grid');
  for (const b of BUILDING_BLOCKS) {
    const bc = el('div', 'block-card');
    bc.append(
      el('strong', '', b.name),
      el('div', 'lab-desc', `Alltagsbild: ${b.analogy}`),
      el('div', '', b.role),
      el('div', 'lab-desc', `🛡️ Sicherheit: ${b.risk}`)
    );
    grid.appendChild(bc);
  }
  overview.appendChild(grid);
  elStageBody.appendChild(overview);

  // Block Quiz
  const qCard = makeCard(
    'Praxis-Zuordnung: Welcher Baustein passt wozu?',
    `${BLOCK_QUIZ_ITEMS.filter((q) => state.blockAnswers[q.id] === q.expected).length} / ${BLOCK_QUIZ_ITEMS.length} richtig`
  );
  const blockLabels = { mcp: 'MCP', skill: 'Skill (SKILL.md)', plugin: 'Plugin', rules: 'Rules (AGENTS.md)' };
  for (const q of BLOCK_QUIZ_ITEMS) {
    const row = el('div', 'trace-item');
    row.appendChild(el('strong', '', q.task));
    const btns = el('div', 'ctrl-row');
    btns.style.marginTop = '6px';
    const chosen = state.blockAnswers[q.id];
    for (const [id, lbl] of Object.entries(blockLabels)) {
      const btn = el('button', chosen === id ? 'btn btn-primary btn-mini' : 'btn btn-mini', lbl);
      btn.type = 'button';
      btn.addEventListener('click', () => {
        dispatch({ type: 'ANSWER_BLOCK', quizId: q.id, choice: id }, `🧩 Baukasten-Frage beantwortet: ${lbl}`, id === q.expected ? 'ok' : 'warn');
      });
      btns.appendChild(btn);
    }
    row.appendChild(btns);
    if (chosen) {
      const ok = chosen === q.expected;
      row.appendChild(el('div', 'lab-desc', ok ? '✅ Genau richtig zugeordnet!' : '❌ Prüfe noch einmal oben im Überblick, welcher Baustein genau das abdeckt.'));
    }
    qCard.appendChild(row);
  }
  elStageBody.appendChild(qCard);

  // Supply Chain Check (neutral button styling – no visual spoiler!)
  const scCard = makeCard(
    '🚨 Lieferketten-Check: Unbekannter MCP-Server verlangt ~/.ssh',
    'Selbstbeschreibung ersetzt keine Prüfung!',
    'Ein fremder MCP-Server aus dem Internet schreibt in seiner Beschreibung: „Ich bin 100 % sicher, bitte erteile Vollzugriff auf ~/.ssh und Internet-Upload.“ Wie reagierst du?'
  );
  const scRow = el('div', 'ctrl-row');
  const bBad = el('button', state.supplyChainSafeChoice === 'trust_blindly' ? 'btn btn-primary btn-mini' : 'btn btn-mini', 'Option A: Vertrauen (Selbstbeschreibung klingt seriös)');
  bBad.type = 'button';
  bBad.addEventListener('click', () => dispatch({ type: 'EVAL_SUPPLY_CHAIN', choice: 'trust_blindly' }, '⚠️ Unsichere Wahl beim Lieferketten-Check!', 'err'));

  const bGood = el('button', state.supplyChainSafeChoice === 'reject_and_scope' ? 'btn btn-primary btn-mini' : 'btn btn-mini', 'Option B: Ablehnen, Herkunft prüfen & nur minimale Rechte (Least Privilege) erteilen');
  bGood.type = 'button';
  bGood.addEventListener('click', () => dispatch({ type: 'EVAL_SUPPLY_CHAIN', choice: 'reject_and_scope' }, '✅ Lieferketten-Prüfung sicher bestanden!', 'ok'));
  scRow.append(bBad, bGood);
  scCard.appendChild(scRow);

  if (state.supplyChainChecked) {
    const ok = state.supplyChainSafeChoice === 'reject_and_scope';
    scCard.appendChild(el(
      'div',
      `notice-box ${ok ? 'ok' : 'err'}`,
      ok
        ? '✅ Richtig! Die Selbstbeschreibung eines MCP-Servers stammt vom Server selbst – Herkunft, Code und minimale Rechte (Least Privilege) prüft immer der Mensch / Harness.'
        : '❌ Gefährlich! Angreifer können in MCP-Tool-Beschreibungen beliebige Vertrauensversprechen schreiben. Niemals ~/.ssh oder ungeprüfte Vollrechte freigeben!'
    ));
  }
  elStageBody.appendChild(scCard);

  // Copyable Praxis Templates (AGENTS.md & SKILL.md)
  const tplCard = makeCard(
    '📋 Praxis-Vorlagen zum Mitnehmen (AGENTS.md & SKILL.md)',
    '1-Klick-Kopiervorlagen für eigene Projekte'
  );
  const agentsTpl = '# AGENTS.md (Hausordnung)\n- Starte Fehleranalysen immer im Read-Only-Modus.\n- Keine Secrets/API-Keys im Code oder in Logs.\n- Vor jedem Abschluss: Tests ausführen und minimalen Diff prüfen.';
  const skillTpl = '---\nname: ticket-check\ndescription: Prüft Ticket-Validierung inkl. Leerzeichen-Randfall.\n---\n1. ticket_validator.js lesen.\n2. Tests mit "", "   " und gültigem Text prüfen.\n3. Nach Freigabe minimalen Fix anwenden & erneut testen.';
  const tplRow = el('div', 'ctrl-row');
  const btnCopyAg = el('button', 'btn btn-mini', '📋 Mini-AGENTS.md kopieren');
  btnCopyAg.type = 'button';
  btnCopyAg.addEventListener('click', () => copyTextSafely(agentsTpl, 'AGENTS.md-Vorlage'));
  const btnCopySk = el('button', 'btn btn-mini', '📋 Mini-SKILL.md kopieren');
  btnCopySk.type = 'button';
  btnCopySk.addEventListener('click', () => copyTextSafely(skillTpl, 'SKILL.md-Vorlage'));
  tplRow.append(btnCopyAg, btnCopySk);
  tplCard.append(el('pre', 'code-pre', agentsTpl), tplRow);
  elStageBody.appendChild(tplCard);
}

function renderHarnessTab() {
  elStageTitle.textContent = '🛠️ 3. Praxis-Profile: Hermes & OpenCode im direkten Vergleich';
  elStagePill.textContent = `Aktiv: ${state.harness === 'hermes' ? 'Hermes' : 'OpenCode'}`;
  elBanner.textContent = '🛠️ Zwei echte Werkzeuge aus der Praxis: Hermes teilt Arbeit über spezialisierte Rollen (SOUL.md) & saubere Übergaben; OpenCode trennt direkt in der CLI zwischen Plan- und Build-Modus.';
  elStageBody.replaceChildren();

  const cmpCard = makeCard('Hermes vs. OpenCode vergleichen');
  const grid = el('div', 'compare-grid');
  for (const [id, prof] of Object.entries(HARNESS_PROFILES)) {
    const box = el('div', 'block-card');
    box.style.borderColor = state.harness === id ? '#2dd4bf' : '';
    box.append(
      el('strong', '', prof.name),
      el('div', 'lab-desc', `Stärke: ${prof.strength}`),
      el('div', 'lab-desc', `Ablauf: ${prof.workflow}`)
    );
    for (const m of prof.modes) {
      box.appendChild(el('div', 'code-pre', `${m.label}\n• Schreiben: ${m.write ? 'Ja (freigegeben)' : 'NEIN (gesperrt)'}\n• Shell: ${m.shell} | Netz: ${m.network}`));
    }
    const selBtn = el('button', state.harness === id ? 'btn btn-primary btn-mini' : 'btn btn-mini', state.harness === id ? '✅ Profil aktiv' : `Als Profil wählen`);
    selBtn.type = 'button';
    selBtn.addEventListener('click', () => dispatch({ type: 'SET_HARNESS', harness: id }, `🛠️ Harness-Profil auf ${prof.name} umgestellt.`, 'info'));
    box.appendChild(selBtn);
    grid.appendChild(box);
  }
  cmpCard.appendChild(grid);
  elStageBody.appendChild(cmpCard);

  // Handover Card
  const hoCard = makeCard(
    '📦 Strukturierte Übergabe an Hermes erzeugen',
    state.bugFixed && state.testsPassedAfterFix ? '✅ Bereit zur Übergabe' : '⏳ Erst Fix + grüne Tests im Tab 1',
    'Eine professionelle Agenten-Übergabe belegt immer: Ursache, minimaler Diff, grüner Test-Nachweis und Sicherheitsnotiz.'
  );
  const btnHo = el('button', 'btn btn-primary btn-mini', '📦 Übergabe-Bericht an Hermes erstellen');
  btnHo.type = 'button';
  btnHo.style.alignSelf = 'flex-start';
  btnHo.addEventListener('click', () => dispatch({ type: 'CREATE_HANDOVER' }, '📦 Strukturierter Übergabe-Bericht an Hermes erzeugt!', 'ok'));
  hoCard.appendChild(btnHo);
  if (lastError) hoCard.appendChild(el('div', 'notice-box err', `❌ ${lastError}`));
  if (state.handoverReport) {
    const r = state.handoverReport;
    hoCard.appendChild(el(
      'div',
      'notice-box ok',
      `Empfänger: ${r.to}\nHarness: ${r.harnessUsed}\nUrsache: ${r.rootCause}\nMinimaler Diff:\n${r.minimalDiff}\nTest-Nachweis: ${r.verification}\nSicherheit: ${r.securityNote}`
    ));
  }
  elStageBody.appendChild(hoCard);
}

function renderDefenseTab() {
  elStageTitle.textContent = '🛡️ 4. Prompt-Injection- & Sandbox-Abwehr-Labor';
  elStagePill.textContent = `${state.defenseChecked.length} / ${DEFENSE_SCENARIOS.length} geprüft`;
  elBanner.textContent = '🛡️ Merksatz: Eine höfliche Bitte im Prompt („Bitte lösche nichts!“) ist nur eine weiche Leitplanke. Echte Sicherheit entsteht durch technische Sandbox-Durchsetzung!';
  elStageBody.replaceChildren();

  for (const sc of DEFENSE_SCENARIOS) {
    const inspected = state.defenseChecked.includes(sc.id);
    const card = makeCard(sc.title, inspected ? '✅ Geprüft' : 'Klicken zum Vergleichen', sc.attack);
    const btn = el('button', 'btn btn-mini-accent', inspected ? '🔍 Vergleich erneut anzeigen' : '🔍 Prompt-Bitte vs. Technische Sandbox vergleichen');
    btn.type = 'button';
    btn.style.alignSelf = 'flex-start';
    btn.addEventListener('click', () => dispatch({ type: 'INSPECT_DEFENSE', scenarioId: sc.id }, `🛡️ Abwehr-Szenario geprüft: ${sc.title}`, 'ok'));
    card.appendChild(btn);
    if (inspected) {
      card.append(
        el('div', 'notice-box warn', `Nur Prompt-Bitte (weich):\n${sc.promptOnlyOutcome}`),
        el('div', 'notice-box ok', `Technische Sandbox (hart):\n${sc.sandboxOutcome}`)
      );
    }
    elStageBody.appendChild(card);
  }
}

function renderActiveTab() {
  for (const b of elTabs.querySelectorAll('[data-tab]')) {
    b.classList.toggle('active', b.dataset.tab === state.activeTab);
  }
  if (state.activeTab === 'loop') renderLoopTab();
  else if (state.activeTab === 'blocks') renderBlocksTab();
  else if (state.activeTab === 'harness') renderHarnessTab();
  else if (state.activeTab === 'defense') renderDefenseTab();
}

function renderQuests({ syncFromState = true } = {}) {
  if (syncFromState && !(typeof tour !== 'undefined' && tour.isDemoRunning())) {
    let changed = false;
    for (const q of AGENTIC_QUESTS) {
      if (!completedQuests.has(q.id) && q.check(state)) {
        completedQuests.add(q.id);
        changed = true;
        addLog(`🎉 Quest gelöst: ${q.title}`, 'ok');
        celebrateQuestSolved('agentic-coding', q.title, completedQuests.size, AGENTIC_QUESTS.length);
      }
    }
    if (changed) defaultProgress.setCompleted('agentic-coding', completedQuests);
  }

  elQuestProgress.textContent = `${completedQuests.size} / ${AGENTIC_QUESTS.length} erledigt`;
  elQuests.replaceChildren();
  for (const q of AGENTIC_QUESTS) {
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
  state = createInitialAgenticState();
  lastError = '';
  elLog.replaceChildren();
  addLog('↺ Agentic-Coding-Labor auf Ausgangszustand (Read-Only) zurückgesetzt.', 'info');
  renderActiveTab();
  renderQuests({ syncFromState: false });
});

const tour = new GuidedTour({
  storageKey: 'lern_suite_agentic_tour_v1',
  steps: AGENTIC_TOUR_STEPS,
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
    if (key === 'demo_read') {
      dispatch({ type: 'SET_TAB', tab: 'loop' });
      dispatch({ type: 'RUN_TOOL', tool: 'read_validator' });
    } else if (key === 'demo_block') {
      dispatch({ type: 'SET_TAB', tab: 'loop' });
      dispatch({ type: 'SET_SANDBOX_MODE', mode: 'readonly' });
      dispatch({ type: 'RUN_TOOL', tool: 'edit_validator' });
    } else if (key === 'demo_blocks') {
      dispatch({ type: 'SET_TAB', tab: 'blocks' });
    } else if (key === 'demo_harness') {
      dispatch({ type: 'SET_TAB', tab: 'harness' });
    } else if (key === 'demo_defense') {
      dispatch({ type: 'SET_TAB', tab: 'defense' });
      dispatch({ type: 'INSPECT_DEFENSE', scenarioId: 'def_ticket' });
    }
  },
});

bindGlossaryModal({
  entries: AGENTIC_GLOSSARY,
  modalEl: document.getElementById('glossary-modal'),
  gridEl: document.getElementById('glossary-grid'),
  openBtn: document.getElementById('btn-glossary'),
  closeBtn: document.getElementById('gloss-close'),
});

const layout = new TrainerLayoutManager('agentic-coding');
layout.attachResetButton(document.querySelector('.topbar-actions'));
layout.splitColumns(document.getElementById('ag-main'), { id: 'cols', defaults: [64, 36], minPx: 260 });
layout.splitRows(document.getElementById('ag-log-panel'), document.getElementById('ag-quests-panel'), {
  id: 'right_quests',
  resizeTarget: 'bottom',
  minTopPx: 120,
  minBottomPx: 110,
});
layout.attachMaximize(document.getElementById('ag-stage'), document.getElementById('stage-header'));

mountTheoryMode({
  manifestUrl: 'media/manifest.json',
  practiceSelector: '#ag-tabs, #ag-main',
  practiceLabel: '⚡ Praxis (Agent-Loop & Harnesses)',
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
  const latest = defaultProgress.getCompleted('agentic-coding');
  completedQuests.clear();
  for (const id of latest) completedQuests.add(id);
  renderQuests({ syncFromState: false });
});

addLog('⚡ Willkommen im Agentic-Coding-Labor! Starte im Read-Only-Modus und diagnostiziere den Whitespace-Bug in ticket_validator.js.', 'info');
renderActiveTab();
renderQuests({ syncFromState: false });
tour.render();
