import { STORAGE_KEY, defaultProgress } from '../../../shared/quest_tracker.js';
import { GAMIFICATION_STORAGE_KEY, defaultGamification } from '../../../shared/gamification.js';
import {
  celebrateGamificationResult,
  createMissionBoardModal,
  mountAdminHud,
} from '../../../shared/gamification_ui.js';
import { GuidedTour } from '../../../shared/tour_engine.js';
import { bindGlossaryModal } from '../../../shared/glossary.js';
import { TrainerLayoutManager } from '../../../shared/layout_manager.js';

import { createInitialState, createStore } from './session/store.js';
import { runCommand } from './terminal/shell.js';
import { findInodeBySimplePath } from './model/world.js';
import { getGroupByGid, getUserByUid, getUserGids } from './model/types.js';
import { formatOctal4 } from './mode/format.js';
import { QUESTS, getQuestById } from './course/quests.js';
import { createLslView } from './ui/lslView.js';
import { createEditorView } from './ui/editorView.js';
import { createSimulatorView } from './ui/simulatorView.js';
import { createTerminalView } from './ui/terminalView.js';
import { createQuestView, questKey } from './ui/questView.js';
import { PERMISSIONS_GLOSSARY, PERMISSIONS_TOUR_STEPS } from './tour.js';
import { TheoryView } from '../../../shared/theory_view.js';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

const VALID_QUEST_KEYS = new Set(QUESTS.map((q) => questKey(q.id)));

function loadValidatedCompleted() {
  const raw = defaultProgress.getCompleted('permissions');
  return new Set(raw.filter((id) => VALID_QUEST_KEYS.has(String(id))));
}

export function bootstrapSuiteApp() {
  const store = createStore(createInitialState());
  const telemetry = {
    inspectedFields: new Set(),
    simulated: new Set(),
    ranLsl: false,
    hintLevel: 0,
    hadSecurityWarning: false,
    usedTerminal: false,
    solvedThisAttempt: false,
    lastAttemptResult: null,
  };
  let completedQuests = loadValidatedCompleted();
  defaultGamification.syncWithCompleted('permissions', [...completedQuests]);
  let mainMode = 'practice'; // 'practice' | 'theory'

  const activeUserBar = document.getElementById('active-user-bar');
  const umaskBadge = document.getElementById('topbar-umask');
  const topbarActions = document.getElementById('topbar-actions');
  const undoBtn = document.getElementById('btn-undo');
  const resetBtn = document.getElementById('btn-reset');
  const beamerBtn = document.getElementById('btn-beamer');
  const revealModeBtn = document.getElementById('btn-reveal-mode');
  const questSummaryPill = document.getElementById('quest-summary-pill');
  const questPanelProgress = document.getElementById('quest-panel-progress');
  const permWorkspace = document.getElementById('perm-workspace');
  const permTheoryWorkspace = document.getElementById('perm-theory-workspace');
  const permModeBar = document.getElementById('perm-mode-bar');
  const glossaryModal = document.getElementById('glossary-modal');
  const toastEl = document.getElementById('toast');

  let toastTimer = null;
  function showToast(message, kind = 'ok') {
    if (!toastEl || !message) return;
    toastEl.textContent = message;
    toastEl.className = `toast is-visible is-${kind}`;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('is-visible');
    }, 3600);
  }

  // 1. Shared Layout Manager (built once on stable DOM containers)
  const layout = new TrainerLayoutManager('permissions');
  layout.attachResetButton(topbarActions);
  layout.splitRows(
    document.getElementById('perm-upper-row'),
    document.getElementById('perm-lower-row'),
    { id: 'perm_main_rows', defaultTopPct: 67, minTopPx: 230, minBottomPx: 175 }
  );
  layout.splitColumns(document.getElementById('perm-upper-row'), {
    id: 'perm_upper_cols',
    defaults: [32, 34, 34],
    minPx: 220,
  });
  layout.splitColumns(document.getElementById('perm-lower-row'), {
    id: 'perm_lower_cols',
    defaults: [52, 48],
    minPx: 240,
  });
  layout.attachMaximize(document.getElementById('panel-lsl'), document.getElementById('hdr-lsl'));
  layout.attachMaximize(document.getElementById('panel-editor'), document.getElementById('hdr-editor'));
  layout.attachMaximize(document.getElementById('panel-simulator'), document.getElementById('hdr-simulator'));

  // 2. Shared Theory & Media View (lazy-loaded on first switch to Theory tab)
  const theoryView = new TheoryView({
    subtabsEl: document.getElementById('theory-subtabs'),
    stageEl: document.getElementById('theory-stage'),
    manifestUrl: 'media/manifest.json',
  });

  // 3. Glossary Modal (pauses tour spotlight while open, restores focus on close)
  let tour = null;
  const glossaryOpener = document.getElementById('btn-glossary');
  bindGlossaryModal({
    entries: PERMISSIONS_GLOSSARY,
    modalEl: glossaryModal,
    gridEl: document.getElementById('glossary-grid'),
    openBtn: glossaryOpener,
    closeBtn: document.getElementById('gloss-close'),
  });
  glossaryOpener?.addEventListener('click', () => {
    tour?.clearSpotlight();
  });
  glossaryModal?.addEventListener('close', () => {
    if (tour && mainMode === 'practice') tour.render();
    glossaryOpener?.focus();
  });

  let lslView;
  let editorView;
  let simulatorView;
  let terminalView;
  let questView;
  let hud;
  let missionBoard;

  function updateProgressBadges() {
    const count = completedQuests.size;
    if (questSummaryPill) questSummaryPill.textContent = `Fortschritt: ${count} / ${QUESTS.length} Quests`;
    if (questPanelProgress) questPanelProgress.textContent = `${count} / ${QUESTS.length} erledigt`;
    hud?.update();
  }

  /**
   * Only called after genuine learner actions (never on passive render or storage reset!).
   * Uses atomic markQuestDone against live storage so Hub resets & other tabs are never clobbered.
   */
  function checkAndPersistActiveQuest() {
    if (savedUserSession !== null) return; // Never persist completions during a Tour Live Demo
    const state = store.getState();
    if (state.questId === null) return;
    const quest = getQuestById(state.questId);
    if (!quest) return;

    const ev = quest.evaluate(state, telemetry);
    if (ev.warning) {
      telemetry.hadSecurityWarning = true;
    }

    if (telemetry.solvedThisAttempt) return;
    if (!ev.passed) return;

    telemetry.solvedThisAttempt = true;
    const key = questKey(quest.id);
    const wasAlreadyCompleted = completedQuests.has(key);

    defaultProgress.markQuestDone('permissions', key);
    completedQuests = loadValidatedCompleted();

    const gamResult = defaultGamification.recordCompletion('permissions', key, {
      baseXp: quest.baseXp || 80,
      usedSolutionHint: telemetry.hintLevel >= 2,
      cleanRun: !telemetry.hadSecurityWarning,
      bonusXp: telemetry.usedTerminal ? 20 : 0,
      usedBonus: telemetry.usedTerminal,
    });
    telemetry.lastAttemptResult = gamResult;

    updateProgressBadges();
    questView.render(state, telemetry, completedQuests, {
      gamificationSummary: gamResult.summary,
      attemptState: telemetry,
    });
    missionBoard?.refresh();

    if (!wasAlreadyCompleted || gamResult.starsImproved || gamResult.rankUp || gamResult.newBadges.length > 0) {
      celebrateGamificationResult({
        result: gamResult,
        quest,
        soundEnabled: defaultGamification.getPrefs().soundEnabled,
      });
    } else {
      showToast(`✓ ${quest.ticketId || `Ticket ${quest.id}`} erneut erfolgreich gelöst!`, 'ok');
    }
  }

  function renderTopbar(state) {
    activeUserBar.replaceChildren();
    for (const u of Object.values(state.world.users)) {
      const isCurrent = u.uid === state.activeUid;
      const btn = el('button', `actor-chip${isCurrent ? ' is-active' : ''}${u.uid === 0 ? ' is-root' : ''}`, u.name);
      btn.type = 'button';
      const groups = getUserGids(u).map((gid) => getGroupByGid(state.world, gid)?.name ?? gid).join(', ');
      btn.title = `${u.name} (UID ${u.uid}) · Gruppen: ${groups} · ${u.role}`;
      btn.setAttribute('aria-pressed', String(isCurrent));
      btn.addEventListener('click', () => {
        if (!isCurrent) {
          const { result } = store.dispatch({ type: 'SU', userName: u.name });
          showToast(result.message, result.ok ? 'ok' : 'err');
          checkAndPersistActiveQuest();
        }
      });
      activeUserBar.appendChild(btn);
    }

    umaskBadge.textContent = `umask ${formatOctal4(state.umask)}`;
    undoBtn.disabled = state.history.length === 0;
    undoBtn.textContent = state.history.length > 0 ? `↶ Undo (${state.history.length})` : '↶ Undo';
    updateProgressBadges();
  }

  function renderAll() {
    const state = store.getState();
    const selectedInode = findInodeBySimplePath(state.world, state.selectedPath);
    const selectedName = state.selectedPath === '/'
      ? '/'
      : state.selectedPath.split('/').filter(Boolean).pop() || '/';

    renderTopbar(state);
    lslView.render(state, selectedInode, selectedName);
    editorView.render(state, selectedInode);
    simulatorView.render(state, selectedInode);
    terminalView.renderPrompt(state);
    questView.render(state, telemetry, completedQuests, {
      gamificationSummary: defaultGamification.getSummary('permissions'),
      attemptState: telemetry,
    });
  }

  function setMode(mode) {
    mainMode = mode === 'theory' ? 'theory' : 'practice';
    if (mainMode === 'theory') {
      layout.unmaximize();
      tour?.clearSpotlight();
      permWorkspace.hidden = true;
      permTheoryWorkspace.hidden = false;
      theoryView.ensureLoaded();
    } else {
      permTheoryWorkspace.hidden = true;
      permWorkspace.hidden = false;
      renderAll();
      tour?.render();
    }
    for (const btn of permModeBar.querySelectorAll('[data-main-mode]')) {
      btn.classList.toggle('active', btn.dataset.mainMode === mainMode);
    }
  }

  permModeBar.addEventListener('click', (ev) => {
    const btn = ev.target.closest('[data-main-mode]');
    if (!btn) return;
    setMode(btn.dataset.mainMode);
  });

  function loadQuest(questId, { silent = false } = {}) {
    telemetry.inspectedFields.clear();
    telemetry.simulated.clear();
    telemetry.ranLsl = false;
    telemetry.hintLevel = 0;
    telemetry.hadSecurityWarning = false;
    telemetry.usedTerminal = false;
    telemetry.solvedThisAttempt = false;
    telemetry.lastAttemptResult = null;
    editorView.resetDraft();

    if (questId === null) {
      store.dispatch({ type: 'RESET', preset: { questId: null } });
      if (!silent) showToast('Freies Labor geladen.', 'ok');
      return;
    }
    const q = getQuestById(questId);
    if (!q) return;
    store.dispatch({ type: 'RESET', preset: { ...q.setup(), questId: q.id } });
    if (!silent) showToast(`${q.ticketId || `Ticket ${q.id}`} geladen: ${q.title}`, 'ok');
  }

  lslView = createLslView({
    treeEl: document.getElementById('vfs-tree'),
    anatomyEl: document.getElementById('lsl-anatomy'),
    explainEl: document.getElementById('lsl-explain'),
    onSelectPath(path) {
      store.dispatch({ type: 'SELECT_PATH', path });
    },
    onInspectField(key) {
      telemetry.inspectedFields.add(key);
      checkAndPersistActiveQuest();
      questView.render(store.getState(), telemetry, completedQuests, {
        gamificationSummary: defaultGamification.getSummary('permissions'),
        attemptState: telemetry,
      });
    },
  });

  editorView = createEditorView({
    containerEl: document.getElementById('editor-panel'),
    onDispatch(action) {
      const res = store.dispatch(action).result;
      checkAndPersistActiveQuest();
      return res;
    },
    onToast: showToast,
  });

  simulatorView = createSimulatorView({
    containerEl: document.getElementById('simulator-panel'),
    onSelectPreview(patch) {
      store.dispatch({ type: 'SET_PREVIEW', ...patch });
      checkAndPersistActiveQuest();
    },
    onSimulated(sig) {
      if (!telemetry.simulated.has(sig)) {
        telemetry.simulated.add(sig);
        checkAndPersistActiveQuest();
      }
    },
  });

  terminalView = createTerminalView({
    outputEl: document.getElementById('term-output'),
    promptEl: document.getElementById('term-prompt'),
    inputEl: document.getElementById('term-input'),
    chipsEl: document.getElementById('term-chips'),
    onRunCommand(cmdText) {
      const current = store.getState();
      const { state: nextState, result } = runCommand(current, cmdText);
      if (result.ok && /^\s*ls\b.*-.*l/.test(cmdText)) {
        telemetry.ranLsl = true;
      }
      if (result.ok && savedUserSession === null && current.questId !== null) {
        const trimmed = cmdText.trim().split(/\s+/)[0]?.toLowerCase() || '';
        if (['chmod', 'chown', 'chgrp', 'umask', 'touch', 'mkdir', 'rm', 'su', 'ls', 'cat'].includes(trimmed)) {
          telemetry.usedTerminal = true;
        }
      }
      if (nextState !== current) {
        editorView.resetDraft();
        store.replaceState({ ...nextState, questId: current.questId }, { type: 'TERMINAL', cmdText }, result);
      } else {
        renderAll();
      }
      checkAndPersistActiveQuest();
      questView.render(store.getState(), telemetry, completedQuests, {
        gamificationSummary: defaultGamification.getSummary('permissions'),
        attemptState: telemetry,
      });
      return result;
    },
  });

  missionBoard = createMissionBoardModal({
    trainerId: 'permissions',
    quests: QUESTS,
    getQuestKey: (q) => questKey(q.id),
    gamification: defaultGamification,
    onSelectQuest: (q) => {
      setMode('practice');
      loadQuest(q.id);
    },
    onReplayQuest: (q) => {
      setMode('practice');
      loadQuest(q.id);
    },
    onResetProgress: () => {
      defaultProgress.resetTrainer('permissions');
      defaultGamification.resetTrainer('permissions');
      completedQuests = loadValidatedCompleted();
      loadQuest(store.getState().questId, { silent: true });
      renderAll();
    },
  });

  hud = mountAdminHud({
    containerEl: document.getElementById('gamification-hud'),
    trainerId: 'permissions',
    gamification: defaultGamification,
    onOpenBoard: (tab) => missionBoard.open(tab),
  });

  questView = createQuestView({
    containerEl: document.getElementById('quest-panel'),
    onSelectQuest: (id) => loadQuest(id),
    onResetQuest: (id) => loadQuest(id),
    onRevealNudge: () => {
      telemetry.hintLevel = Math.max(telemetry.hintLevel, 1);
    },
    onRevealSolutionHint: () => {
      telemetry.hintLevel = 2;
    },
    onOpenMissionBoard: (tab) => missionBoard.open(tab),
  });

  // 4. Isolated, reproducible Tour Live Demos (saves & restores active user quest/world/undo!)
  let savedUserSession = null;

  function captureUserSessionForDemo() {
    if (savedUserSession !== null) return;
    savedUserSession = {
      state: structuredClone(store.getState()),
      telemetry: {
        inspectedFields: new Set(telemetry.inspectedFields),
        simulated: new Set(telemetry.simulated),
        ranLsl: telemetry.ranLsl,
      },
    };
  }

  function restoreUserSessionFromDemo({ silent = false } = {}) {
    if (savedUserSession === null) return;
    const snap = savedUserSession;
    savedUserSession = null;
    telemetry.inspectedFields = snap.telemetry.inspectedFields;
    telemetry.simulated = snap.telemetry.simulated;
    telemetry.ranLsl = snap.telemetry.ranLsl;
    editorView.resetDraft();
    store.replaceState(snap.state, { type: 'DEMO_RESTORE' }, { ok: true });
    if (!silent) showToast('Dein vorheriger Übungsstand wurde wiederhergestellt.', 'ok');
  }

  function runTourDemo(demoKey) {
    layout.unmaximize();
    setMode('practice');

    if (demoKey === 'demo_start_quest1') {
      savedUserSession = null;
      loadQuest(1);
      renderAll();
      tour?.render();
      return;
    }

    captureUserSessionForDemo();

    if (demoKey === 'demo_id') {
      loadQuest(null, { silent: true });
      const res = runCommand(store.getState(), 'id');
      terminalView.appendEntry('cmd', 'anna@kurs:/srv/projekt$ id');
      terminalView.appendEntry('out', res.result.output);
      showToast('Tour-Demo: Annas Ausweis (UID 1000) & Gruppen im Terminal! (Beim Weiterklicken/Schließen bleibt dein Übungsstand erhalten.)', 'ok');
    } else if (demoKey === 'demo_lsl') {
      loadQuest(null, { silent: true });
      store.dispatch({ type: 'SELECT_PATH', path: '/srv/projekt/entwurf.txt' });
      showToast('Tour-Demo: Klicke links einzelne Zeichen von -rw-rw---- an!', 'ok');
    } else if (demoKey === 'demo_dir_x') {
      loadQuest(null, { silent: true });
      store.dispatch({ type: 'SU', userName: 'root' });
      store.dispatch({ type: 'CHMOD', path: '/srv/freigabe', modeText: '2774' });
      store.dispatch({ type: 'SELECT_PATH', path: '/srv/freigabe/ausgabe.txt' });
      store.dispatch({ type: 'SET_PREVIEW', previewUid: 1002, previewOp: 'read' });
      showToast('Tour-Demo: /srv/freigabe hat o-x (2774) – gast scheitert am Ordner!', 'ok');
    } else if (demoKey === 'demo_octal') {
      loadQuest(null, { silent: true });
      store.dispatch({ type: 'SELECT_PATH', path: '/home/anna/.ssh/id_ed25519' });
      showToast('Tour-Demo: Schau in der Matrix auf „Summe“: rw- = 4+2+0 = 6 -> 0600!', 'ok');
    } else if (demoKey === 'demo_chmod_gw') {
      loadQuest(null, { silent: true });
      const s = store.getState();
      findInodeBySimplePath(s.world, '/srv/projekt/entwurf.txt').mode = 0o0640;
      store.replaceState({ ...s, activeUid: 1000, selectedPath: '/srv/projekt/entwurf.txt', previewUid: 1001, previewOp: 'write' });
      const { result } = store.dispatch({ type: 'CHMOD', path: '/srv/projekt/entwurf.txt', modeText: 'g+w' });
      terminalView.appendEntry('cmd', 'anna@kurs:/srv/projekt$ chmod g+w entwurf.txt');
      terminalView.appendEntry('coach-ok', `✓ ${result.message}`);
      showToast('Tour-Demo: 0640 -> chmod g+w -> 0660! Ben darf jetzt rechts schreiben!', 'ok');
    } else if (demoKey === 'demo_owner_trap') {
      loadQuest(null, { silent: true });
      const s = store.getState();
      findInodeBySimplePath(s.world, '/srv/projekt/entwurf.txt').mode = 0o0044;
      store.replaceState({ ...s, activeUid: 1000, selectedPath: '/srv/projekt/entwurf.txt', previewUid: 1000, previewOp: 'read' });
      showToast('Tour-Demo: Eigentümerfalle 0044! Anna besitzt die Datei und wird gesperrt – probiere rechts auch ben!', 'ok');
    } else if (demoKey === 'demo_sticky') {
      loadQuest(null, { silent: true });
      store.dispatch({ type: 'SELECT_PATH', path: '/tmp/anna-cache.tmp' });
      store.dispatch({ type: 'SET_PREVIEW', previewUid: 1001, previewOp: 'delete' });
      showToast('Tour-Demo: /tmp hat 1777 (Sticky Bit +t) – ben darf Annas Datei nicht löschen!', 'ok');
    }

    renderAll();
    tour?.render();
  }

  tour = new GuidedTour({
    storageKey: 'lern_suite_permissions_tour_v1',
    steps: PERMISSIONS_TOUR_STEPS,
    onDemo: runTourDemo,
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
  });

  // Restore saved user session whenever the learner closes the Tour or steps away from a Demo
  for (const id of ['tour-close', 'tour-prev', 'tour-next']) {
    document.getElementById(id)?.addEventListener('click', () => {
      if (savedUserSession !== null) {
        restoreUserSessionFromDemo({ silent: id !== 'tour-close' });
      }
    });
  }

  // 5. Topbar Controls
  undoBtn.addEventListener('click', () => {
    editorView.resetDraft();
    const { result } = store.dispatch({ type: 'UNDO' });
    showToast(result.message, result.ok ? 'ok' : 'err');
  });

  resetBtn.addEventListener('click', () => {
    loadQuest(store.getState().questId);
  });

  let beamerOn = false;
  beamerBtn.addEventListener('click', () => {
    beamerOn = !beamerOn;
    document.documentElement.classList.toggle('beamer-mode', beamerOn);
    beamerBtn.classList.toggle('is-active', beamerOn);
    beamerBtn.setAttribute('aria-pressed', String(beamerOn));
    showToast(beamerOn ? 'Beamer-Modus aktiviert (große Schrift).' : 'Standard-Ansicht aktiviert.', 'ok');
  });

  let quizModeOn = false;
  revealModeBtn.addEventListener('click', () => {
    quizModeOn = !quizModeOn;
    simulatorView.setQuizMode(quizModeOn);
    revealModeBtn.classList.toggle('is-active', quizModeOn);
    revealModeBtn.setAttribute('aria-pressed', String(quizModeOn));
    renderAll();
    showToast(
      quizModeOn
        ? 'Aufdeck-Modus aktiv: Ergebnis wird im Simulator erst nach Klick gezeigt!'
        : 'Live-Modus aktiv: Zugriffsergebnis wird direkt angezeigt.',
      'ok'
    );
  });

  // 6. Cross-Tab Sync (strictly replaces local set without writing back!)
  window.addEventListener('storage', (ev) => {
    if (ev.storageArea !== window.localStorage) return;
    if (ev.key !== null && ev.key !== STORAGE_KEY && ev.key !== GAMIFICATION_STORAGE_KEY) return;
    completedQuests = loadValidatedCompleted();
    if (ev.key === null || ev.key === STORAGE_KEY) {
      defaultGamification.syncWithCompleted('permissions', [...completedQuests]);
    }
    hud?.update();
    missionBoard?.refresh();
    renderAll();
  });

  store.subscribe(() => renderAll());
  terminalView.init(() => store.getState());
  renderAll();
  tour.render();
}

if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', bootstrapSuiteApp);
}
