import { defaultProgress } from '../../../shared/quest_tracker.js';
import { GuidedTour } from '../../../shared/tour_engine.js';
import { bindGlossaryModal } from '../../../shared/glossary.js';
import { TrainerLayoutManager } from '../../../shared/layout_manager.js';
import { mountTheoryMode } from '../../../shared/theory_view.js';
import { attachTerminalHistory, celebrateQuestSolved } from '../../../shared/suite_ux.js';
import { GIT_GLOSSARY, GIT_QUESTS, GIT_TOUR_STEPS } from './git_content.js';
import { GitSandbox } from './git_engine.js';
import { renderGitGraphSVG } from './git_graph_svg.js';

const sb = new GitSandbox();
const completedQuests = new Set(defaultProgress.getCompleted('git'));
const revealedHints = new Set();

const elWorking = document.getElementById('working-list');
const elStaging = document.getElementById('staging-list');
const elLocal = document.getElementById('local-info');
const elRemote = document.getElementById('remote-info');
const elHeadPill = document.getElementById('head-pill');
const elGraph = document.getElementById('graph-box');
const elConflictBox = document.getElementById('conflict-box');
const elConflictList = document.getElementById('conflict-list');
const elConsoleLog = document.getElementById('console-log');
const elConsoleForm = document.getElementById('console-form');
const elConsolePrompt = document.getElementById('console-prompt');
const elConsoleInput = document.getElementById('console-input');
const elQuests = document.getElementById('quests-list');
const elQuestProgress = document.getElementById('quest-progress');

const btnUndo = document.getElementById('btn-undo');
const btnReset = document.getElementById('btn-reset');
const btnQuickEdit = document.getElementById('btn-quick-edit');
const btnQuickAdd = document.getElementById('btn-quick-add');
const btnQuickPush = document.getElementById('btn-quick-push');
const btnConflictDemo = document.getElementById('btn-conflict-demo');
const btnRemoteCommit = document.getElementById('btn-remote-commit');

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
  const res = sb.execute(cmd);
  if (res.clear) elConsoleLog.replaceChildren();
  else logEntry(cmd, res);
  renderAll();
  return res;
}

function renderZones() {
  const st = sb.getStatus();
  const unstagedSet = new Set(st.unstaged.map((u) => u.file));
  const untrackedSet = new Set(st.untracked);
  const stagedSet = new Set(st.staged.map((s) => s.file));

  // Working Dir
  elWorking.replaceChildren();
  for (const f of Object.keys(sb.working).sort()) {
    const row = document.createElement('div');
    const isCf = sb.conflicts.has(f);
    const isDirty = unstagedSet.has(f) || untrackedSet.has(f);
    row.className = 'file-pill ' + (isCf ? 'fp-conflict' : isDirty ? 'fp-mod' : 'fp-clean');
    const left = document.createElement('span');
    left.textContent = `${isCf ? '⚔ ' : isDirty ? '✎ ' : '📄 '}${f}`;
    const tag = document.createElement('span');
    tag.textContent = isCf ? 'KONFLIKT' : untrackedSet.has(f) ? 'neu' : isDirty ? 'geändert' : 'sauber';
    row.append(left, tag);
    elWorking.appendChild(row);
  }

  // Staging Area
  elStaging.replaceChildren();
  if (st.staged.length === 0) {
    const m = document.createElement('span');
    m.className = 'muted';
    m.textContent = '(Karton leer – bereit für git add)';
    elStaging.appendChild(m);
  } else {
    for (const s of st.staged) {
      const row = document.createElement('div');
      row.className = 'file-pill fp-staged';
      row.textContent = `+ ${s.file} (${s.status})`;
      elStaging.appendChild(row);
    }
  }

  // Local Repo
  elHeadPill.textContent = `HEAD → ${st.branch}`;
  elLocal.replaceChildren();
  const l1 = document.createElement('div');
  l1.textContent = `Commits: ${sb.commits.size} (aktuell ${sb.headCommitId()})`;
  const l2 = document.createElement('div');
  l2.className = 'muted';
  l2.textContent = `Branches: ${Array.from(sb.branches.keys()).join(', ')}`;
  elLocal.append(l1, l2);

  // Remote
  elRemote.replaceChildren();
  for (const [rb, rcid] of sb.remoteBranches.entries()) {
    const row = document.createElement('div');
    row.className = 'file-pill fp-clean';
    const localCid = sb.branches.get(rb);
    const statusTxt = localCid === rcid ? 'synchron ✓' : sb.commits.has(rcid) ? 'lokal voraus' : 'Cloud voraus!';
    row.textContent = `origin/${rb} @ ${rcid} (${statusTxt})`;
    elRemote.appendChild(row);
  }
}

function renderConflicts() {
  if (sb.conflicts.size === 0) {
    elConflictBox.hidden = true;
    return;
  }
  elConflictBox.hidden = false;
  elConflictList.replaceChildren();

  for (const [file, cf] of sb.conflicts.entries()) {
    const card = document.createElement('div');
    card.className = 'conflict-card';

    const title = document.createElement('strong');
    title.textContent = `Konflikt in ${file} (${sb.head.ref} vs. ${cf.branchName})`;

    const cols = document.createElement('div');
    cols.className = 'conflict-cols';
    const preO = document.createElement('pre');
    preO.className = 'conflict-pre';
    preO.textContent = `Aktuell (${sb.head.ref}):\n${cf.ours}`;
    const preT = document.createElement('pre');
    preT.className = 'conflict-pre';
    preT.textContent = `Eingehend (${cf.branchName}):\n${cf.theirs}`;
    cols.append(preO, preT);

    const btns = document.createElement('div');
    btns.className = 'conflict-btns';
    for (const [choice, label] of [
      ['ours', `Aktuell (${sb.head.ref}) behalten`],
      ['theirs', `Eingehend (${cf.branchName}) übernehmen`],
      ['both', 'Beide behalten'],
    ]) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn btn-mini-accent';
      b.textContent = label;
      b.addEventListener('click', () => {
        const res = sb.resolveConflict(file, choice);
        logEntry(`resolve(${file}, ${choice})`, res);
        renderAll();
      });
      btns.appendChild(b);
    }

    card.append(title, cols, btns);
    elConflictList.appendChild(card);
  }
}

function renderQuests() {
  if (!(typeof tour !== 'undefined' && tour.isDemoRunning())) {
    let changed = false;
    for (const q of GIT_QUESTS) {
      if (!completedQuests.has(q.id) && q.check(sb)) {
        completedQuests.add(q.id);
        changed = true;
        celebrateQuestSolved('git', q.title, completedQuests.size, GIT_QUESTS.length);
      }
    }
    if (changed) defaultProgress.setCompleted('git', completedQuests);
  }
  elQuestProgress.textContent = `${completedQuests.size} / ${GIT_QUESTS.length} erledigt`;
  elQuests.replaceChildren();

  for (const q of GIT_QUESTS) {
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
  const br = sb.head.type === 'branch' ? sb.head.ref : sb.head.ref;
  elConsolePrompt.textContent = `git(${br})$`;
  renderZones();
  elGraph.replaceChildren(renderGitGraphSVG(sb));
  renderConflicts();
  renderQuests();
}

elConsoleForm.addEventListener('submit', (ev) => {
  ev.preventDefault();
  const cmd = elConsoleInput.value;
  if (!cmd.trim()) return;
  runCmd(cmd);
  elConsoleInput.value = '';
});
attachTerminalHistory(elConsoleInput, elConsoleForm);

let editCounter = 1;
btnQuickEdit.addEventListener('click', () => {
  const res = sb.editWorkingFile('app.js', `console.log("Version ${++editCounter}");\n`);
  logEntry(`edit app.js "console.log('Version ${editCounter}');"`, res);
  renderAll();
});
btnQuickAdd.addEventListener('click', () => runCmd('git add .'));
btnQuickPush.addEventListener('click', () => runCmd('git push'));
btnRemoteCommit.addEventListener('click', () => {
  const res = sb.simulateRemoteCommit();
  logEntry('☁ origin/main neuer Team-Commit', res);
  renderAll();
});
btnConflictDemo.addEventListener('click', () => {
  runCmd('git switch -c design-a');
  runCmd('edit app.js "const titel = \'Blaues Design\';"');
  runCmd('git add app.js');
  runCmd('git commit -m "Design A"');
  runCmd('git switch main');
  runCmd('edit app.js "const titel = \'Gruenes Design\';"');
  runCmd('git add app.js');
  runCmd('git commit -m "Design B auf main"');
  runCmd('git merge design-a');
});

btnUndo.addEventListener('click', () => {
  if (sb.undo()) renderAll();
});
btnReset.addEventListener('click', () => {
  sb.reset();
  elConsoleLog.replaceChildren();
  printWelcome();
  renderAll();
});

const tour = new GuidedTour({
  storageKey: 'lern_suite_git_tour_v1',
  steps: GIT_TOUR_STEPS,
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
    if (key === 'demo_first_commit') {
      runCmd('edit app.js "console.log(\'Hallo Git!\');"');
      runCmd('git add app.js');
      runCmd('git commit -m "Begruessung angepasst"');
    } else if (key === 'demo_branch') {
      if (!sb.branches.has('feature')) runCmd('git switch -c feature');
      runCmd('edit feature.txt "Neues Feature"');
      runCmd('git add .');
      runCmd('git commit -m "Feature hinzugefuegt"');
    } else if (key === 'demo_merge') {
      runCmd('git switch main');
      if (sb.branches.has('feature')) runCmd('git merge feature');
    } else if (key === 'demo_conflict') {
      btnConflictDemo.click();
    } else if (key === 'demo_push') {
      runCmd('git switch main');
      runCmd('git push');
    }
  },
});

bindGlossaryModal({
  entries: GIT_GLOSSARY,
  modalEl: document.getElementById('glossary-modal'),
  gridEl: document.getElementById('glossary-grid'),
  openBtn: document.getElementById('btn-glossary'),
  closeBtn: document.getElementById('gloss-close'),
});

function printWelcome() {
  logEntry('git status', {
    output: 'Willkommen im Git-Trainer! Du startest auf Branch "main" bei Commit c1.',
    coach: 'Folge der Geführten Tour oben oder löse Quest 1 (edit → git add → git commit)!',
  });
}

window.addEventListener('storage', () => {
  const latest = defaultProgress.getCompleted('git');
  completedQuests.clear();
  for (const id of latest) completedQuests.add(id);
  renderQuests();
});

const layout = new TrainerLayoutManager('git');
layout.attachResetButton(document.querySelector('.topbar-actions'));
layout.splitRows(document.getElementById('git-zones-row'), document.getElementById('git-main'), {
  id: 'zones_h',
  resizeTarget: 'top',
  minTopPx: 90,
  minBottomPx: 220,
});
layout.splitColumns(document.getElementById('git-main'), { id: 'cols', defaults: [54, 46], minPx: 260 });
layout.splitRows(document.getElementById('git-console-panel'), document.getElementById('git-quests-panel'), {
  id: 'right_quests',
  resizeTarget: 'bottom',
  minTopPx: 120,
  minBottomPx: 90,
});
layout.attachMaximize(document.getElementById('git-graph-pane'), document.getElementById('git-graph-header'));

mountTheoryMode({
  manifestUrl: 'media/manifest.json',
  practiceSelector: '#git-zones-row, #git-main, body > .ls-splitter-row',
  practiceLabel: '🔀 Praxis (Git-Sandbox)',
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
