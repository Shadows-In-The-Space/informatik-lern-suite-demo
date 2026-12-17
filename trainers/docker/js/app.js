import { defaultProgress } from '../../../shared/quest_tracker.js';
import { GuidedTour } from '../../../shared/tour_engine.js';
import { bindGlossaryModal } from '../../../shared/glossary.js';
import { TrainerLayoutManager } from '../../../shared/layout_manager.js';
import { mountTheoryMode } from '../../../shared/theory_view.js';
import { attachTerminalHistory, celebrateQuestSolved } from '../../../shared/suite_ux.js';
import { DOCKER_GLOSSARY, DOCKER_QUESTS, DOCKER_TOUR_STEPS } from './docker_content.js';
import { DockerSandbox } from './docker_engine.js';
import { renderDockerHarborSVG } from './docker_svg.js';

const sb = new DockerSandbox();
const completedQuests = new Set(defaultProgress.getCompleted('docker'));
const revealedHints = new Set();

const elDockerfile = document.getElementById('dockerfile-editor');
const elAppVer = document.getElementById('app-ver-label');
const elImagesCount = document.getElementById('images-count');
const elLayersBody = document.getElementById('layers-body');
const elHarborPill = document.getElementById('harbor-pill');
const elHarborBox = document.getElementById('harbor-box');
const elConsoleLog = document.getElementById('console-log');
const elConsoleForm = document.getElementById('console-form');
const elConsoleInput = document.getElementById('console-input');
const elQuests = document.getElementById('quests-list');
const elQuestProgress = document.getElementById('quest-progress');

const btnUndo = document.getElementById('btn-undo');
const btnReset = document.getElementById('btn-reset');
const btnQuickBuild = document.getElementById('btn-quick-build');
const btnBumpApp = document.getElementById('btn-bump-app');
const btnCurl8080 = document.getElementById('btn-curl-8080');

function logEntry(cmd, res) {
  const entry = document.createElement('div');
  entry.className = 'con-entry';
  const i = document.createElement('div');
  i.className = 'con-in';
  i.textContent = `$ ${cmd}`;
  entry.appendChild(i);
  if (res.output) {
    const p = document.createElement('pre');
    p.className = 'con-out';
    p.textContent = res.output;
    entry.appendChild(p);
  }
  if (res.error) {
    const p = document.createElement('pre');
    p.className = 'con-err';
    p.textContent = res.error;
    entry.appendChild(p);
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

function runCmd(cmd) {
  sb.dockerfile = elDockerfile.value;
  const res = sb.execute(cmd);
  if (res.clear) elConsoleLog.replaceChildren();
  else logEntry(cmd, res);
  renderAll();
  return res;
}

function renderImages() {
  elImagesCount.textContent = `${sb.images.size} Images`;
  elLayersBody.replaceChildren();
  for (const img of Array.from(sb.images.values()).reverse()) {
    const card = document.createElement('div');
    card.className = 'img-card';
    const head = document.createElement('div');
    head.className = 'img-head';
    const left = document.createElement('span');
    left.textContent = `🧊 ${img.tag}`;
    const right = document.createElement('span');
    right.textContent = `${img.sizeMb} MB`;
    head.append(left, right);
    card.appendChild(head);

    for (const l of img.layers) {
      const row = document.createElement('div');
      row.className = 'layer-row ' + (l.cached ? 'layer-cached' : 'layer-built');
      const instr = document.createElement('span');
      instr.textContent = l.instr;
      const badge = document.createElement('span');
      badge.textContent = l.cached ? 'CACHED ⚡' : `NEU #${l.hash}`;
      row.append(instr, badge);
      card.appendChild(row);
    }
    elLayersBody.appendChild(card);
  }
}

function renderQuests() {
  if (!(typeof tour !== 'undefined' && tour.isDemoRunning())) {
    let changed = false;
    for (const q of DOCKER_QUESTS) {
      if (!completedQuests.has(q.id) && q.check(sb)) {
        completedQuests.add(q.id);
        changed = true;
        celebrateQuestSolved('docker', q.title, completedQuests.size, DOCKER_QUESTS.length);
      }
    }
    if (changed) defaultProgress.setCompleted('docker', completedQuests);
  }
  elQuestProgress.textContent = `${completedQuests.size} / ${DOCKER_QUESTS.length} erledigt`;
  elQuests.replaceChildren();
  for (const q of DOCKER_QUESTS) {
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

function renderAll() {
  btnUndo.disabled = sb.undoStack.length === 0;
  elAppVer.textContent = `app.js v${sb.appCodeVersion}`;
  elHarborPill.textContent = `${sb.containers.size} Container · ${sb.volumes.size} Volumes · ${sb.networks.size} Netze`;
  renderImages();
  elHarborBox.replaceChildren(renderDockerHarborSVG(sb));
  renderQuests();
}

elDockerfile.value = sb.dockerfile;

elConsoleForm.addEventListener('submit', (ev) => {
  ev.preventDefault();
  const cmd = elConsoleInput.value;
  if (!cmd.trim()) return;
  runCmd(cmd);
  elConsoleInput.value = '';
});
attachTerminalHistory(elConsoleInput, elConsoleForm);

btnQuickBuild.addEventListener('click', () => runCmd('docker build -t meine-app .'));
btnBumpApp.addEventListener('click', () => {
  const res = sb.bumpAppCode();
  logEntry(`✎ app.js -> v${sb.appCodeVersion}`, res);
  renderAll();
});
btnCurl8080.addEventListener('click', () => runCmd('curl localhost:8080'));

btnUndo.addEventListener('click', () => {
  if (sb.undo()) {
    elDockerfile.value = sb.dockerfile;
    renderAll();
  }
});
btnReset.addEventListener('click', () => {
  sb.reset();
  elDockerfile.value = sb.dockerfile;
  elConsoleLog.replaceChildren();
  printWelcome();
  renderAll();
});

const tour = new GuidedTour({
  storageKey: 'lern_suite_docker_tour_v1',
  steps: DOCKER_TOUR_STEPS,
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
    if (key === 'demo_build_cache') {
      runCmd('docker build -t meine-app .');
      sb.bumpAppCode();
      runCmd('docker build -t meine-app .');
    } else if (key === 'demo_run_port') {
      if (!sb.images.has('meine-app')) runCmd('docker build -t meine-app .');
      if (!sb.containers.has('web')) runCmd('docker run -d -p 8080:80 --name web meine-app');
      runCmd('curl localhost:8080');
    } else if (key === 'demo_volume') {
      if (!sb.images.has('meine-app')) runCmd('docker build -t meine-app .');
      if (!sb.containers.has('vol_demo')) runCmd('docker run -d -v meinvol:/data --name vol_demo meine-app');
      runCmd('docker exec vol_demo write notiz.txt "Ueberlebt!"');
      runCmd('docker rm -f vol_demo');
    } else if (key === 'demo_compose') {
      runCmd('docker compose up -d');
    }
  },
});

bindGlossaryModal({
  entries: DOCKER_GLOSSARY,
  modalEl: document.getElementById('glossary-modal'),
  gridEl: document.getElementById('glossary-grid'),
  openBtn: document.getElementById('btn-glossary'),
  closeBtn: document.getElementById('gloss-close'),
});

function printWelcome() {
  logEntry('docker images', {
    output: 'Willkommen im Docker-Trainer! Links liegt dein Dockerfile – baue es mit "docker build -t meine-app .".',
    coach: 'Folge der Geführten Tour oben oder starte mit Quest 1!',
  });
}

window.addEventListener('storage', () => {
  const latest = defaultProgress.getCompleted('docker');
  completedQuests.clear();
  for (const id of latest) completedQuests.add(id);
  renderQuests();
});

const layout = new TrainerLayoutManager('docker');
layout.attachResetButton(document.querySelector('.topbar-actions'));
layout.splitColumns(document.getElementById('docker-main'), { id: 'cols', defaults: [38, 62], minPx: 240 });
layout.splitRows(document.getElementById('dockerfile-panel'), document.getElementById('layers-panel'), {
  id: 'left_df',
  resizeTarget: 'top',
  minTopPx: 100,
  minBottomPx: 120,
});
layout.splitRows(document.getElementById('harbor-panel'), document.getElementById('docker-console-panel'), {
  id: 'right_harbor',
  resizeTarget: 'top',
  minTopPx: 150,
  minBottomPx: 110,
});
layout.splitRows(document.getElementById('docker-console-panel'), document.getElementById('docker-quests-panel'), {
  id: 'right_quests',
  resizeTarget: 'bottom',
  minTopPx: 100,
  minBottomPx: 90,
});
layout.attachMaximize(document.getElementById('harbor-panel'), document.getElementById('harbor-header'));
layout.attachMaximize(document.getElementById('layers-panel'), document.getElementById('layers-header'));

mountTheoryMode({
  manifestUrl: 'media/manifest.json',
  practiceSelector: '#docker-main',
  practiceLabel: '🐳 Praxis (Container-Hafen)',
  onModeChange: (m) => {
    if (m === 'theory') {
      layout.unmaximize();
      document.querySelectorAll('.tour-spotlight').forEach((el) => el.classList.remove('tour-spotlight'));
    } else {
      tour.render();
    }
  },
});

printWelcome();
renderAll();
tour.render();
