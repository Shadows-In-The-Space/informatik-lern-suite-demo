import { defaultProgress } from '../../../shared/quest_tracker.js';
import { GuidedTour } from '../../../shared/tour_engine.js';
import { bindGlossaryModal } from '../../../shared/glossary.js';
import { TrainerLayoutManager } from '../../../shared/layout_manager.js';
import { mountTheoryMode } from '../../../shared/theory_view.js';
import { celebrateQuestSolved } from '../../../shared/suite_ux.js';
import { buildSandboxSrcdoc } from './sandbox_builder.js';
import {
  BOOTSTRAP_SNIPPETS,
  STARTER_CODE,
  WEBDEV_GLOSSARY,
  WEBDEV_QUESTS,
  WEBDEV_TOUR_STEPS,
} from './webdev_content.js';

const state = {
  html: STARTER_CODE.html,
  css: STARTER_CODE.css,
  js: STARTER_CODE.js,
  activeTab: 'html',
  enableCss: true,
  enableBootstrap: true,
  enableJs: true,
  showGridOverlay: false,
  showBoxModel: false,
  viewport: '100%',
  initialDomCount: null,
  eventLog: [],
};

const completedQuests = new Set(defaultProgress.getCompleted('webdev'));
const revealedHints = new Set();
let activeIframe = null;
let renderTimer = null;

const elEditor = document.getElementById('code-editor');
const elEditorTabs = document.getElementById('editor-tabs');
const elSnippets = document.getElementById('snippets-bar');
const elPreviewShell = document.getElementById('preview-shell');
const elVpLbl = document.getElementById('vp-width-lbl');
const elVpControls = document.getElementById('viewport-controls');
const elBoxReadout = document.getElementById('box-readout');
const elDomTree = document.getElementById('dom-tree');
const elDomCount = document.getElementById('dom-count');
const elJsConsole = document.getElementById('js-console');
const elQuests = document.getElementById('quests-list');
const elQuestProgress = document.getElementById('quest-progress');

const togCss = document.getElementById('tog-css');
const togBs = document.getElementById('tog-bs');
const togJs = document.getElementById('tog-js');
const togGrid = document.getElementById('tog-grid');
const togBox = document.getElementById('tog-box');
const btnKillReload = document.getElementById('btn-kill-reload');
const btnClearCon = document.getElementById('btn-clear-con');
const btnReset = document.getElementById('btn-reset');

function appendJsLog(text, kind = 'log') {
  const row = document.createElement('div');
  row.className = 'js-line' + (kind === 'error' ? ' js-line-err' : kind === 'event' ? ' js-line-ev' : '');
  row.textContent = text;
  elJsConsole.appendChild(row);
  elJsConsole.scrollTop = elJsConsole.scrollHeight;
  while (elJsConsole.children.length > 80) elJsConsole.removeChild(elJsConsole.firstChild);
}

function renderDomTree(node) {
  elDomTree.replaceChildren();
  if (!node || typeof node !== 'object') return;
  const MAX_RENDER_NODES = 160;
  const MAX_RENDER_DEPTH = 8;
  const seen = new WeakSet();
  let rendered = 0;

  const walk = (n, depth) => {
    if (!n || typeof n !== 'object' || depth > MAX_RENDER_DEPTH || rendered >= MAX_RENDER_NODES) return;
    if (seen.has(n)) return;
    seen.add(n);
    rendered++;

    const row = document.createElement('div');
    row.className = 'dom-node';
    row.style.paddingLeft = `${depth * 14}px`;

    const tag = document.createElement('span');
    tag.className = 'dom-tag';
    tag.textContent = `<${String(n.tag || 'node').slice(0, 24)}>`;
    row.appendChild(tag);

    if (typeof n.id === 'string' && n.id) {
      const idEl = document.createElement('span');
      idEl.className = 'dom-id';
      idEl.textContent = ` #${n.id.slice(0, 32)}`;
      row.appendChild(idEl);
    }
    if (typeof n.classes === 'string' && n.classes) {
      const clEl = document.createElement('span');
      clEl.className = 'dom-cls';
      clEl.textContent = ` .${n.classes.slice(0, 60).split(/\s+/).slice(0, 2).join('.')}`;
      row.appendChild(clEl);
    }
    if (typeof n.text === 'string' && n.text) {
      const txEl = document.createElement('span');
      txEl.className = 'dom-txt';
      txEl.textContent = ` "${n.text.slice(0, 40)}"`;
      row.appendChild(txEl);
    }
    elDomTree.appendChild(row);
    if (Array.isArray(n.children)) {
      for (const ch of n.children) {
        if (rendered >= MAX_RENDER_NODES) break;
        walk(ch, depth + 1);
      }
    }
  };
  if (Array.isArray(node.children)) {
    for (const ch of node.children) walk(ch, 0);
  }
}

function mountSandboxedPreview() {
  // Replace iframe cleanly to guarantee full isolation & reset any stuck loops
  const iframe = document.createElement('iframe');
  iframe.className = 'preview-iframe';
  iframe.setAttribute('sandbox', 'allow-scripts'); // STRICT: NO allow-same-origin!
  iframe.setAttribute('title', 'Isolierte Schüler-Vorschau');
  iframe.srcdoc = buildSandboxSrcdoc(state);
  elPreviewShell.replaceChildren(iframe);
  activeIframe = iframe;
}

function schedulePreview() {
  clearTimeout(renderTimer);
  renderTimer = setTimeout(() => {
    mountSandboxedPreview();
    renderQuests();
  }, 180);
}

function updateToggleButtons() {
  togCss.textContent = state.enableCss ? '🎨 CSS: An' : '🎨 CSS: Aus';
  togCss.className = state.enableCss ? 'btn btn-mini-accent' : 'btn btn-mini';
  togBs.textContent = state.enableBootstrap ? '🧱 Bootstrap: An' : '🧱 Bootstrap: Aus';
  togBs.className = state.enableBootstrap ? 'btn btn-mini-accent' : 'btn btn-mini';
  togJs.textContent = state.enableJs ? '⚡ JS: An' : '⚡ JS: Aus';
  togJs.className = state.enableJs ? 'btn btn-mini-accent' : 'btn btn-mini';
  togGrid.className = state.showGridOverlay ? 'btn btn-mini-accent' : 'btn btn-mini';
  togBox.className = state.showBoxModel ? 'btn btn-mini-accent' : 'btn btn-mini';
  elPreviewShell.style.width = state.viewport === '100%' ? '100%' : `${state.viewport}px`;
  elVpLbl.textContent = state.viewport === '100%' ? 'Desktop (100%)' : `${state.viewport}px`;
}

function renderQuests() {
  if (!(typeof tour !== 'undefined' && tour.isDemoRunning())) {
    let changed = false;
    for (const q of WEBDEV_QUESTS) {
      if (!completedQuests.has(q.id) && q.check(state)) {
        completedQuests.add(q.id);
        changed = true;
        celebrateQuestSolved('webdev', q.title, completedQuests.size, WEBDEV_QUESTS.length);
      }
    }
    if (changed) defaultProgress.setCompleted('webdev', completedQuests);
  }
  elQuestProgress.textContent = `${completedQuests.size} / ${WEBDEV_QUESTS.length} erledigt`;
  elQuests.replaceChildren();
  for (const q of WEBDEV_QUESTS) {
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

function switchTab(tab) {
  state.activeTab = tab;
  elEditor.value = state[tab];
  for (const b of elEditorTabs.querySelectorAll('.ed-tab')) {
    b.classList.toggle('active', b.dataset.tab === tab);
  }
}

// Strict validated postMessage listener from sandboxed iframe (with rate limiting)
let msgWindowStart = Date.now();
let msgCountInWindow = 0;
window.addEventListener('message', (ev) => {
  if (!activeIframe || ev.source !== activeIframe.contentWindow) return;
  const now = Date.now();
  if (now - msgWindowStart > 1000) {
    msgWindowStart = now;
    msgCountInWindow = 0;
  }
  if (++msgCountInWindow > 40) return;

  const msg = ev.data;
  if (!msg || typeof msg !== 'object' || msg.source !== 'webdev-sandbox') return;

  if (msg.type === 'dom' && msg.payload) {
    const cnt = Number(msg.payload.nodeCount) || 0;
    if (state.initialDomCount === null && cnt > 0) state.initialDomCount = cnt;
    else if (state.initialDomCount !== null && cnt > state.initialDomCount) {
      state.eventLog.push('web:dom_grew');
      renderQuests();
    }
    elDomCount.textContent = `${cnt} Knoten`;
    renderDomTree(msg.payload.tree);
  } else if (msg.type === 'console' && msg.payload) {
    appendJsLog(String(msg.payload.text || '').slice(0, 260), msg.payload.level === 'error' ? 'error' : 'log');
  } else if (msg.type === 'event' && msg.payload) {
    const p = msg.payload;
    const kind = String(p.kind || '').slice(0, 24);
    const tag = String(p.tag || '').slice(0, 24);
    const id = String(p.id || '').slice(0, 32);
    appendJsLog(`⚡ Event: ${kind} auf <${tag}${id ? '#' + id : ''}>`, 'event');
    if (kind === 'click' && (tag === 'button' || id === 'klick-btn')) {
      state.eventLog.push('web:js_click');
      renderQuests();
    }
  } else if (msg.type === 'box' && msg.payload) {
    const b = msg.payload;
    const normQuad = (arr) =>
      Array.isArray(arr) ? arr.slice(0, 4).map((v) => Math.max(0, Math.min(9999, Math.round(Number(v) || 0)))) : [0, 0, 0, 0];
    const margin = normQuad(b.margin);
    const padding = normQuad(b.padding);
    const tag = String(b.tag || '').slice(0, 24);
    const id = String(b.id || '').slice(0, 32);
    const width = Math.max(0, Math.min(9999, Math.round(Number(b.width) || 0)));
    const height = Math.max(0, Math.min(9999, Math.round(Number(b.height) || 0)));
    const border = Math.max(0, Math.min(999, Math.round(Number(b.border) || 0)));
    state.eventLog.push('web:box_inspected');
    elBoxReadout.textContent =
      `📦 <${tag}${id ? '#' + id : ''}> · Größe: ${width}×${height}px · ` +
      `Margin (orange): ${margin.join('/')}px · Border: ${border}px · Padding (grün): ${padding.join('/')}px`;
    renderQuests();
  }
});

// Snippets
for (const sn of BOOTSTRAP_SNIPPETS) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'btn btn-mini';
  b.textContent = sn.label;
  b.addEventListener('click', () => {
    state[sn.target] += sn.code;
    switchTab(sn.target);
    mountSandboxedPreview();
    renderQuests();
  });
  elSnippets.appendChild(b);
}

elEditorTabs.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-tab]');
  if (b) switchTab(b.dataset.tab);
});

elEditor.addEventListener('input', () => {
  state[state.activeTab] = elEditor.value;
  schedulePreview();
});

togCss.addEventListener('click', () => { state.enableCss = !state.enableCss; updateToggleButtons(); mountSandboxedPreview(); });
togBs.addEventListener('click', () => { state.enableBootstrap = !state.enableBootstrap; updateToggleButtons(); mountSandboxedPreview(); });
togJs.addEventListener('click', () => { state.enableJs = !state.enableJs; updateToggleButtons(); mountSandboxedPreview(); });
togGrid.addEventListener('click', () => {
  state.showGridOverlay = !state.showGridOverlay;
  if (state.showGridOverlay) state.eventLog.push('web:grid_on');
  updateToggleButtons();
  mountSandboxedPreview();
  renderQuests();
});
togBox.addEventListener('click', () => {
  state.showBoxModel = !state.showBoxModel;
  updateToggleButtons();
  mountSandboxedPreview();
});

elVpControls.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-vp]');
  if (!b) return;
  state.viewport = b.dataset.vp;
  if (state.viewport === '375') state.eventLog.push('web:mobile_view');
  updateToggleButtons();
  renderQuests();
});

btnKillReload.addEventListener('click', () => {
  appendJsLog('⏹ Sandbox gestoppt & sauber neu geladen.', 'event');
  mountSandboxedPreview();
});
btnClearCon.addEventListener('click', () => elJsConsole.replaceChildren());
btnReset.addEventListener('click', () => {
  state.html = STARTER_CODE.html;
  state.css = STARTER_CODE.css;
  state.js = STARTER_CODE.js;
  state.enableCss = true;
  state.enableBootstrap = true;
  state.enableJs = true;
  state.showGridOverlay = false;
  state.showBoxModel = false;
  state.viewport = '100%';
  state.initialDomCount = null;
  elJsConsole.replaceChildren();
  switchTab('html');
  updateToggleButtons();
  mountSandboxedPreview();
  renderQuests();
});

const tour = new GuidedTour({
  storageKey: 'lern_suite_webdev_tour_v1',
  steps: WEBDEV_TOUR_STEPS,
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
    if (key === 'demo_html_only') {
      state.enableCss = false;
      state.enableBootstrap = false;
    } else if (key === 'demo_boxmodel') {
      state.enableCss = true;
      state.enableBootstrap = true;
      state.showBoxModel = true;
    } else if (key === 'demo_responsive') {
      state.enableCss = true;
      state.enableBootstrap = true;
      state.showGridOverlay = true;
      state.viewport = '375';
      state.eventLog.push('web:grid_on', 'web:mobile_view');
    } else if (key === 'demo_all_on') {
      state.enableCss = true;
      state.enableBootstrap = true;
      state.enableJs = true;
      state.viewport = '100%';
      state.showGridOverlay = false;
    }
    updateToggleButtons();
    mountSandboxedPreview();
    renderQuests();
  },
});

bindGlossaryModal({
  entries: WEBDEV_GLOSSARY,
  modalEl: document.getElementById('glossary-modal'),
  gridEl: document.getElementById('glossary-grid'),
  openBtn: document.getElementById('btn-glossary'),
  closeBtn: document.getElementById('gloss-close'),
});

const layout = new TrainerLayoutManager('webdev');
layout.attachResetButton(document.querySelector('.topbar-actions'));
layout.splitColumns(document.getElementById('web-main'), { id: 'cols', defaults: [43, 57], minPx: 260 });
layout.splitRows(document.getElementById('web-editor-panel'), document.getElementById('web-quests-panel'), {
  id: 'left_quests',
  resizeTarget: 'bottom',
  minTopPx: 140,
  minBottomPx: 95,
});
layout.splitRows(document.getElementById('web-preview-panel'), document.getElementById('web-inspect-panel'), {
  id: 'right_inspect',
  resizeTarget: 'bottom',
  minTopPx: 160,
  minBottomPx: 95,
});
layout.splitColumns(document.getElementById('web-inspect-panel'), { id: 'inspect_cols', defaults: [50, 50], minPx: 140 });
layout.attachMaximize(document.getElementById('web-preview-panel'), document.getElementById('viewport-controls'));

mountTheoryMode({
  manifestUrl: 'media/manifest.json',
  practiceSelector: '#web-main',
  practiceLabel: '🌐 Praxis (Web-Sandbox)',
  onModeChange: (m) => {
    if (m === 'theory') {
      layout.unmaximize();
      document.querySelectorAll('.tour-spotlight').forEach((el) => el.classList.remove('tour-spotlight'));
    } else {
      tour.render();
    }
  },
});

// Keep local quest set synced if user resets progress in another Hub tab
window.addEventListener('storage', () => {
  const latest = defaultProgress.getCompleted('webdev');
  completedQuests.clear();
  for (const id of latest) completedQuests.add(id);
  renderQuests();
});

switchTab('html');
updateToggleButtons();
mountSandboxedPreview();
renderQuests();
tour.render();
