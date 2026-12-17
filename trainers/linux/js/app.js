import { STORAGE_KEY, defaultProgress } from '../../../shared/quest_tracker.js';
import { GAMIFICATION_STORAGE_KEY, defaultGamification } from '../../../shared/gamification.js';
import {
  celebrateGamificationResult,
  createMissionBoardModal,
  formatStarsText,
  mountAdminHud,
} from '../../../shared/gamification_ui.js';
import { GuidedTour } from '../../../shared/tour_engine.js';
import { bindGlossaryModal } from '../../../shared/glossary.js';
import { TrainerLayoutManager } from '../../../shared/layout_manager.js';
import { showSuiteToast } from '../../../shared/suite_ux.js';
import { COMMAND_DOCS, explainCommandTokens } from './commands_meta.js';
import { QUESTS } from './quests.js';
import { ShellEngine } from './shell.js';
import { LINUX_GLOSSARY, LINUX_TOUR_STEPS } from './tour.js';
import { TheoryView } from '../../../shared/theory_view.js';
import { mountArchiveLab } from './archive_lab.js';
import { VirtualFS, getFileByteSize, relativePath } from './vfs.js';

const vfs = new VirtualFS();
const shell = new ShellEngine(vfs);

let showHidden = false;
let historyIdx = -1;
let activeCategory = 'Alle';
let lastEffects = [];
let activePreview = { targetPaths: [], createPaths: [], errorPaths: [], sourcePaths: [], hint: '' };
const completedQuests = new Set(defaultProgress.getCompleted('linux'));
defaultGamification.syncWithCompleted('linux', [...completedQuests]);
const solvedThisSandbox = new Set();
const hintLevels = new Map();
const visibleNudges = new Set();
const revealedHints = new Set();
const lastSolvedDebriefs = new Map();
let inputLoadedFromAssist = false;
let assistUsedSinceSolve = false;

const elBreadcrumbs = document.getElementById('breadcrumbs');
const elAnatomy = document.getElementById('anatomy-bar');
const elTerm = document.getElementById('terminal-output');
const elPromptForm = document.getElementById('prompt-form');
const elPromptLabel = document.getElementById('prompt-label');
const elInput = document.getElementById('cmd-input');
const elTree = document.getElementById('tree-container');
const elBanner = document.getElementById('action-banner');
const elInspectorBody = document.getElementById('inspector-body');
const elQuests = document.getElementById('quests-list');
const elQuestProgress = document.getElementById('quest-progress');
const elCatTabs = document.getElementById('category-tabs');
const elCmdGrid = document.getElementById('cmd-grid');
const elCmdDetail = document.getElementById('cmd-detail');
const btnHidden = document.getElementById('btn-hidden');
const btnUndo = document.getElementById('btn-undo');
const btnReset = document.getElementById('btn-reset');

function displayCwd(absPath) {
  if (absPath === vfs.home) return '~';
  if (absPath.startsWith(vfs.home + '/')) return '~' + absPath.slice(vfs.home.length);
  return absPath;
}

function setPromptInput(cmdText, focus = true, { fromAssist = false } = {}) {
  inputLoadedFromAssist = Boolean(fromAssist);
  elInput.value = cmdText;
  updateLivePreview();
  if (focus) {
    elInput.focus();
    elInput.setSelectionRange(cmdText.length, cmdText.length);
  }
}

function appendTerminalEntry(cmdLine, res) {
  const entry = document.createElement('div');
  entry.className = 'term-entry';

  const header = document.createElement('div');
  header.className = 'term-cmd-line';
  const uSpan = document.createElement('span');
  uSpan.className = 'term-prompt-user';
  uSpan.textContent = `${vfs.user}@${vfs.host}`;
  const sep = document.createTextNode(':');
  const pSpan = document.createElement('span');
  pSpan.className = 'term-prompt-path';
  pSpan.textContent = displayCwd(res.cwdBefore || vfs.cwd);
  const cmdText = document.createTextNode(`$ ${cmdLine}`);
  header.append(uSpan, sep, pSpan, cmdText);
  entry.appendChild(header);

  if (res.stdout) {
    const pre = document.createElement('pre');
    pre.className = 'term-stdout';
    pre.textContent = res.stdout;
    entry.appendChild(pre);
  }
  if (res.stderr) {
    const pre = document.createElement('pre');
    pre.className = 'term-stderr';
    pre.textContent = res.stderr;
    entry.appendChild(pre);
  }
  if (res.coach) {
    const coach = document.createElement('div');
    coach.className = res.ok ? 'term-coach' : 'term-coach term-coach-err';
    coach.textContent = `${res.ok ? '💡 ' : '🧭 Coach: '}${res.coach}`;
    entry.appendChild(coach);
  }
  elTerm.appendChild(entry);
  elTerm.scrollTop = elTerm.scrollHeight;
}

function renderBreadcrumbs() {
  elBreadcrumbs.replaceChildren();
  const parts = vfs.cwd === '/' ? [] : vfs.cwd.slice(1).split('/');
  const crumbs = [{ label: '/', path: '/' }];
  let acc = '';
  for (const p of parts) {
    acc += '/' + p;
    crumbs.push({ label: p, path: acc });
  }
  crumbs.forEach((c, idx) => {
    if (idx > 0) {
      const s = document.createElement('span');
      s.className = 'crumb-sep';
      s.textContent = '›';
      elBreadcrumbs.appendChild(s);
    }
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'crumb-btn' + (idx === crumbs.length - 1 ? ' crumb-current' : '');
    b.textContent = c.label;
    b.title = `Klicke fuer passenden cd-Befehl nach ${c.path}`;
    b.addEventListener('click', () => inspectNode(c.path));
    elBreadcrumbs.appendChild(b);
  });
}

function renderAnatomy(inputText) {
  elAnatomy.replaceChildren();
  const chips = explainCommandTokens(inputText, vfs);
  if (chips.length === 0) {
    const span = document.createElement('span');
    span.className = 'anatomy-placeholder';
    span.textContent = 'Tippe einen Befehl (z. B. cd projekte, mkdir -p a/b, cp dokumente/notizen.txt projekte/backup/ oder grep ERROR logs/server.log | wc -l) – jeder Baustein wird live erklaert!';
    elAnatomy.appendChild(span);
    return;
  }
  for (const c of chips) {
    const el = document.createElement('span');
    el.className = `chip chip-${c.kind}`;
    const tok = document.createElement('span');
    tok.className = 'chip-tok';
    tok.textContent = c.token;
    const desc = document.createElement('span');
    desc.textContent = `= ${c.desc}`;
    el.append(tok, desc);
    elAnatomy.appendChild(el);
  }
}

function renderBanner() {
  elBanner.className = 'action-banner';
  if (activePreview.hint) {
    elBanner.classList.add('is-preview');
    elBanner.textContent = `👁 Vorschau beim Tippen: ${activePreview.hint}`;
    return;
  }
  if (lastEffects.length > 0) {
    const labels = lastEffects.map((e) => e.label).filter(Boolean);
    if (labels.length > 0) {
      elBanner.classList.add('is-effect');
      elBanner.textContent = `✨ Ausgefuehrt: ${labels.slice(0, 3).join(' · ')}`;
      return;
    }
  }
  elBanner.textContent = 'Klicke einen Ordner im Baum an, um den passenden cd-Befehl zu lernen – oder eine Datei, um ihren Inhalt zu sehen.';
}

function renderTree() {
  elTree.replaceChildren();
  const fxMap = new Map();
  for (const fx of lastEffects) {
    if (fx.path) fxMap.set(fx.path, fx.kind);
  }
  const targetSet = new Set(activePreview.targetPaths);
  const sourceSet = new Set(activePreview.sourcePaths);
  const createSet = new Set(activePreview.createPaths);
  const errSet = new Set(activePreview.errorPaths);

  const walk = (absPath, name, node, depth) => {
    const row = document.createElement('div');
    row.className = 'tree-node';
    row.style.paddingLeft = `${8 + depth * 18}px`;

    if (absPath === vfs.cwd) row.classList.add('is-cwd');
    if (targetSet.has(absPath)) row.classList.add('preview-target');
    if (sourceSet.has(absPath)) row.classList.add('preview-source');
    if (createSet.has(absPath)) row.classList.add('preview-create');
    if (errSet.has(absPath)) row.classList.add('preview-error');

    const fxKind = fxMap.get(absPath);
    if (fxKind) row.classList.add(`fx-${fxKind}`);

    const isArchive = node.type === 'file' && Boolean(node.archive);
    const icon = document.createElement('span');
    icon.textContent = node.type === 'dir' ? (absPath === vfs.cwd ? '📂' : '📁') : (isArchive ? '📦' : '📄');

    const label = document.createElement('span');
    label.className = node.type === 'dir' ? 'node-name-dir' : (isArchive ? 'node-name-archive' : 'node-name-file');
    if (name.startsWith('.')) label.classList.add('node-hidden');
    label.textContent = absPath === '/' ? '/ (Wurzel)' : name + (node.type === 'dir' ? '/' : '');

    row.append(icon, label);

    if (isArchive) {
      const apill = document.createElement('span');
      apill.className = 'archive-pill';
      const comp = node.archive.compression;
      apill.textContent = node.archive.format === 'tar'
        ? (comp && comp !== 'none' ? `tar+${comp}` : 'tar')
        : (node.archive.format === 'zip' ? 'zip' : comp || 'archiv');
      row.appendChild(apill);
    }

    if (absPath === vfs.cwd) {
      const badge = document.createElement('span');
      badge.className = 'cwd-badge';
      badge.textContent = '📍 DU BIST HIER';
      row.appendChild(badge);
    }

    const perms = document.createElement('span');
    perms.className = 'perms-badge' + (node.type === 'file' && node.perms.includes('x') ? ' perms-exec' : '');
    perms.textContent = (node.type === 'dir' ? 'd' : '-') + node.perms;
    row.appendChild(perms);

    row.addEventListener('click', () => inspectNode(absPath));
    elTree.appendChild(row);

    if (node.type === 'dir') {
      const keys = Object.keys(node.children)
        .filter((k) => showHidden || !k.startsWith('.'))
        .sort((a, b) => {
          const da = node.children[a].type === 'dir' ? 0 : 1;
          const db = node.children[b].type === 'dir' ? 0 : 1;
          return da - db || a.localeCompare(b);
        });
      for (const k of keys) {
        const childAbs = absPath === '/' ? `/${k}` : `${absPath}/${k}`;
        walk(childAbs, k, node.children[k], depth + 1);
      }
    }
  };

  walk('/', '/', vfs.root, 0);
}

function quoteArg(arg) {
  return /\s/.test(arg) ? `"${arg.replace(/"/g, '\\"')}"` : arg;
}

function inspectNode(absPath) {
  const node = vfs.getNode(absPath);
  elInspectorBody.replaceChildren();
  if (!node) return;

  const rel = relativePath(vfs.cwd, absPath);
  const safeRel = quoteArg(rel);
  const info = document.createElement('div');
  info.style.display = 'flex';
  info.style.justifyContent = 'space-between';
  info.style.alignItems = 'center';
  info.style.gap = '8px';

  const left = document.createElement('span');
  if (node.type === 'dir') {
    const suggested = absPath === vfs.cwd ? 'pwd' : `cd ${safeRel}`;
    left.textContent = `Ordner ${absPath} · Relativ von hier: ${rel} · Befehl: ${suggested}`;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn-mini';
    btn.textContent = `In Terminal uebernehmen: ${suggested}`;
    btn.addEventListener('click', () => setPromptInput(suggested, true, { fromAssist: true }));
    info.append(left, btn);
    elInspectorBody.appendChild(info);
  } else if (node.archive) {
    const byteLen = getFileByteSize(node);
    const origBytes = node.archive.originalBytes || byteLen;
    let suggested = `tar -tvf ${safeRel}`;
    if (node.archive.format === 'zip') {
      suggested = `unzip -l ${safeRel}`;
    } else if (node.archive.format === 'tar') {
      const fMap = { none: '', gzip: 'z', bzip2: 'j', xz: 'J' };
      const f = fMap[node.archive.compression] || '';
      suggested = `tar -t${f}vf ${safeRel}`;
    } else {
      const uMap = { gzip: 'gunzip -k', bzip2: 'bunzip2 -k', xz: 'unxz -k' };
      suggested = `${uMap[node.archive.compression] || 'gunzip -k'} ${safeRel}`;
    }
    left.textContent = `Archiv ${absPath} (${node.perms}, ${byteLen} B statt ${origBytes} B)`;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn-mini';
    btn.textContent = `Mit "${suggested}" prüfen`;
    btn.addEventListener('click', () => setPromptInput(suggested, true, { fromAssist: true }));
    info.append(left, btn);
    elInspectorBody.appendChild(info);

    const pre = document.createElement('pre');
    pre.className = 'inspector-pre';
    pre.textContent = node.content || '(Archiv)';
    elInspectorBody.appendChild(pre);
  } else {
    const suggested = `cat ${safeRel}`;
    const byteLen = getFileByteSize(node);
    left.textContent = `Datei ${absPath} (${node.perms}, ${byteLen} Bytes)`;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn-mini';
    btn.textContent = `Mit "${suggested}" lesen`;
    btn.addEventListener('click', () => setPromptInput(suggested, true, { fromAssist: true }));
    info.append(left, btn);
    elInspectorBody.appendChild(info);

    const pre = document.createElement('pre');
    pre.className = 'inspector-pre';
    pre.textContent = node.content || '(leere Datei)';
    elInspectorBody.appendChild(pre);
  }
}

let hud = null;
let missionBoard = null;

function renderQuests() {
  if (!(typeof tour !== 'undefined' && tour.isDemoRunning())) {
    let changed = false;
    for (const q of QUESTS) {
      if (!solvedThisSandbox.has(q.id) && q.check(vfs, shell.executedCommands)) {
        solvedThisSandbox.add(q.id);
        const wasAlreadyDone = completedQuests.has(q.id);
        completedQuests.add(q.id);
        changed = true;

        defaultProgress.setCompleted('linux', completedQuests);
        const gamRes = defaultGamification.recordCompletion('linux', q.id, {
          baseXp: q.baseXp || 80,
          usedSolutionHint: (hintLevels.get(q.id) || 0) >= 2,
          cleanRun: !assistUsedSinceSolve,
        });
        assistUsedSinceSolve = false;
        lastSolvedDebriefs.set(q.id, {
          debrief: q.debrief,
          attemptStars: gamRes.attemptStars,
          gainedXp: gamRes.gainedXp,
        });

        if (!wasAlreadyDone || gamRes.starsImproved || gamRes.rankUp || gamRes.newBadges.length > 0) {
          celebrateGamificationResult({
            result: gamRes,
            quest: q,
            soundEnabled: defaultGamification.getPrefs().soundEnabled,
          });
        } else {
          showSuiteToast(`✓ ${q.ticketId || q.title} erneut sauber gelöst!`, 'ok');
        }
      }
    }
    if (changed) defaultProgress.setCompleted('linux', completedQuests);
  }

  const gamSummary = defaultGamification.getSummary('linux');
  hud?.update();
  missionBoard?.refresh();

  elQuestProgress.textContent = `${completedQuests.size} / ${QUESTS.length} erledigt · ★ ${gamSummary.totalStars}/${gamSummary.maxStars}`;
  elQuests.replaceChildren();

  let nextTargetMarked = false;
  for (const q of QUESTS) {
    const isDone = completedQuests.has(q.id);
    const rec = gamSummary.quests[q.id] || null;
    const isNextTarget = !isDone && !nextTargetMarked;
    if (isNextTarget) nextTargetMarked = true;

    const card = document.createElement('div');
    card.className = `quest-card${isDone ? ' done' : ''}${isNextTarget ? ' is-next-target' : ''}`;
    card.dataset.questId = q.id;

    const meta = document.createElement('div');
    meta.className = 'gam-ticket-meta';
    const tid = document.createElement('span');
    tid.className = 'gam-ticket-id';
    tid.textContent = q.ticketId || q.id;
    meta.appendChild(tid);

    if (q.urgency) {
      const urg = document.createElement('span');
      urg.className = 'gam-urgency-tag';
      urg.textContent = q.urgency;
      meta.appendChild(urg);
    }
    if (q.reporter) {
      const rep = document.createElement('span');
      rep.className = 'gam-reporter-tag';
      rep.textContent = `Von: ${q.reporter}`;
      meta.appendChild(rep);
    }
    if (isNextTarget) {
      const nxt = document.createElement('span');
      nxt.className = 'gam-next-tag';
      nxt.textContent = '▶ Nächstes Ticket';
      meta.appendChild(nxt);
    }
    if (rec) {
      const st = document.createElement('span');
      st.className = 'gam-stars is-earned';
      st.textContent = formatStarsText(rec.stars);
      meta.appendChild(st);
    }
    card.appendChild(meta);

    const top = document.createElement('div');
    top.className = 'quest-top';

    const title = document.createElement('span');
    title.className = 'quest-title';
    title.textContent = `${isDone ? '✅ ' : '⬜ '}${q.title}`;

    const btns = document.createElement('div');
    btns.style.display = 'flex';
    btns.style.gap = '4px';
    btns.style.flexWrap = 'wrap';

    const nudgeBtn = document.createElement('button');
    nudgeBtn.type = 'button';
    nudgeBtn.className = 'btn-mini';
    nudgeBtn.textContent = visibleNudges.has(q.id) ? '💡 Aus' : '💡 Denkanstoß';
    nudgeBtn.title = 'Kostenloser konzeptioneller Hinweis (3 ★ bleiben möglich)';
    nudgeBtn.addEventListener('click', () => {
      if (visibleNudges.has(q.id)) visibleNudges.delete(q.id);
      else {
        visibleNudges.add(q.id);
        hintLevels.set(q.id, Math.max(hintLevels.get(q.id) || 0, 1));
      }
      renderQuests();
    });

    const hintBtn = document.createElement('button');
    hintBtn.type = 'button';
    hintBtn.className = 'btn-mini';
    hintBtn.textContent = revealedHints.has(q.id) ? '🔑 Aus' : '🔑 Lösung (-1 ★)';
    hintBtn.title = 'Konkrete Lösung anzeigen (kostet den Tipp-Stern)';
    hintBtn.addEventListener('click', () => {
      if (revealedHints.has(q.id)) revealedHints.delete(q.id);
      else {
        revealedHints.add(q.id);
        hintLevels.set(q.id, 2);
      }
      renderQuests();
    });

    btns.append(nudgeBtn, hintBtn);
    top.append(title, btns);
    card.appendChild(top);

    if (q.story) {
      const story = document.createElement('div');
      story.className = 'quest-desc';
      story.textContent = q.story;
      card.appendChild(story);
    }

    const goal = document.createElement('div');
    goal.textContent = q.goal;
    card.appendChild(goal);

    const debriefInfo = lastSolvedDebriefs.get(q.id);
    if (debriefInfo && debriefInfo.debrief) {
      const db = document.createElement('div');
      db.className = 'gam-debrief';
      const xpTxt = debriefInfo.gainedXp > 0 ? ` · +${debriefInfo.gainedXp} XP` : '';
      db.textContent = `💬 ${debriefInfo.debrief} (${formatStarsText(debriefInfo.attemptStars)}${xpTxt})`;
      card.appendChild(db);
    }

    if (visibleNudges.has(q.id) && q.nudge) {
      const nudge = document.createElement('div');
      nudge.className = 'gam-nudge-box';
      nudge.textContent = `💡 Denkanstoß: ${q.nudge}`;
      card.appendChild(nudge);
    }

    if (revealedHints.has(q.id)) {
      const hint = document.createElement('div');
      hint.className = 'quest-hint';
      hint.textContent = `🔑 Lösungstipp: ${q.hint}`;
      card.appendChild(hint);
    }
    elQuests.appendChild(card);
  }

  if (gamSummary.isComplete) {
    const certBtn = document.createElement('button');
    certBtn.type = 'button';
    certBtn.className = 'btn btn-primary';
    certBtn.textContent = `🏆 Alle ${QUESTS.length} Tickets gelöst! Go-Live-Zertifikat öffnen`;
    certBtn.addEventListener('click', () => missionBoard?.open('certificate'));
    elQuests.appendChild(certBtn);
  }
}

function renderLexicon() {
  const categories = ['Alle', ...new Set(Object.values(COMMAND_DOCS).map((d) => d.category))];
  elCatTabs.replaceChildren();
  for (const cat of categories) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'cat-tab' + (cat === activeCategory ? ' active' : '');
    b.textContent = cat;
    b.addEventListener('click', () => {
      activeCategory = cat;
      renderLexicon();
    });
    elCatTabs.appendChild(b);
  }

  elCmdGrid.replaceChildren();
  for (const [name, info] of Object.entries(COMMAND_DOCS)) {
    if (activeCategory !== 'Alle' && info.category !== activeCategory) continue;
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'cmd-chip';
    chip.textContent = name;
    chip.title = info.short;
    chip.addEventListener('click', () => showCommandDetail(name, chip));
    elCmdGrid.appendChild(chip);
  }
}

function showCommandDetail(name, clickedChip) {
  for (const el of elCmdGrid.querySelectorAll('.cmd-chip')) {
    el.classList.remove('selected');
  }
  if (clickedChip) clickedChip.classList.add('selected');

  const d = COMMAND_DOCS[name];
  elCmdDetail.replaceChildren();

  const h3 = document.createElement('h3');
  h3.textContent = `${name}  (${d.syntax})`;
  const p = document.createElement('p');
  p.textContent = d.explain;
  elCmdDetail.append(h3, p);

  for (const ex of d.examples) {
    const row = document.createElement('div');
    row.className = 'example-row';
    const code = document.createElement('span');
    code.textContent = `$ ${ex}`;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn-mini';
    btn.textContent = 'Testen';
    btn.addEventListener('click', () => setPromptInput(ex, true, { fromAssist: true }));
    row.append(code, btn);
    elCmdDetail.appendChild(row);
  }
}

function updateLivePreview() {
  const val = elInput.value;
  if (!val.trim()) inputLoadedFromAssist = false;
  renderAnatomy(val);
  activePreview = shell.previewInput(val);
  renderBanner();
  renderTree();
}

function renderAll() {
  elPromptLabel.textContent = `${vfs.user}@${vfs.host}:${displayCwd(vfs.cwd)}$`;
  btnUndo.disabled = vfs.undoStack.length === 0;
  btnHidden.textContent = showHidden ? '👁 Versteckte: An' : '👁 Versteckte: Aus';
  renderBreadcrumbs();
  renderBanner();
  renderTree();
  renderQuests();
}

elPromptForm.addEventListener('submit', (ev) => {
  ev.preventDefault();
  const raw = elInput.value;
  const usedAssistForThisCmd = inputLoadedFromAssist;
  inputLoadedFromAssist = false;
  const cwdBefore = vfs.cwd;
  const res = shell.execute(raw);
  res.cwdBefore = cwdBefore;

  if (res.ok && usedAssistForThisCmd && !(typeof tour !== 'undefined' && tour.isDemoRunning())) {
    assistUsedSinceSolve = true;
  }

  if (res.clear) {
    elTerm.replaceChildren();
  } else if (raw.trim()) {
    appendTerminalEntry(raw, res);
  }

  // Automatically reveal hidden files in the visual tree when user discovers `ls -a`
  if (res.ok && /^ls\s+.*-[a-zA-Z]*a/.test(raw.trim())) {
    showHidden = true;
  }

  lastEffects = res.effects || [];
  activePreview = { targetPaths: [], createPaths: [], errorPaths: [], sourcePaths: [], hint: '' };
  elInput.value = '';
  historyIdx = shell.history.length;
  renderAnatomy('');
  renderAll();
});

elInput.addEventListener('input', updateLivePreview);

elInput.addEventListener('keydown', (ev) => {
  if (ev.key === 'Tab') {
    ev.preventDefault();
    const { completed, matches } = shell.complete(elInput.value);
    if (completed !== elInput.value) {
      elInput.value = completed;
      updateLivePreview();
    } else if (matches.length > 1) {
      appendTerminalEntry(elInput.value, {
        ok: true,
        stdout: matches.join('  ') + '\n',
        stderr: '',
        coach: 'Mehrere Treffer – tippe 1–2 Buchstaben weiter und druecke erneut Tab.',
        cwdBefore: vfs.cwd,
      });
    }
  } else if (ev.key === 'ArrowUp') {
    ev.preventDefault();
    if (shell.history.length === 0) return;
    historyIdx = Math.max(0, historyIdx - 1);
    elInput.value = shell.history[historyIdx] || '';
    updateLivePreview();
  } else if (ev.key === 'ArrowDown') {
    ev.preventDefault();
    if (shell.history.length === 0) return;
    historyIdx = Math.min(shell.history.length, historyIdx + 1);
    elInput.value = shell.history[historyIdx] || '';
    updateLivePreview();
  }
});

btnHidden.addEventListener('click', () => {
  showHidden = !showHidden;
  renderAll();
});

btnUndo.addEventListener('click', () => {
  if (vfs.undo()) {
    lastEffects = [{ kind: 'modified', path: vfs.cwd, label: 'Letzte Aenderung rueckgaengig gemacht!' }];
    renderAll();
  }
});

function resetSandboxWorkspace() {
  vfs.reset();
  shell.executedCommands = [];
  solvedThisSandbox.clear();
  hintLevels.clear();
  visibleNudges.clear();
  revealedHints.clear();
  lastSolvedDebriefs.clear();
  inputLoadedFromAssist = false;
  assistUsedSinceSolve = false;
  lastEffects = [{ kind: 'highlight', path: vfs.cwd, label: 'Übungsumgebung auf Anfangszustand zurückgesetzt (deine gelösten Quests & Sterne bleiben erhalten!).' }];
  elTerm.replaceChildren();
  printWelcome();
  renderAll();
}

btnReset.addEventListener('click', () => {
  resetSandboxWorkspace();
});

function printWelcome() {
  appendTerminalEntry('welcome', {
    ok: true,
    stdout: 'Willkommen im visuellen Linux-Terminal-Trainer!\nRechts siehst du deinen kompletten Ordnerbaum live.\n',
    stderr: '',
    coach: 'Starte mit Quest 1 rechts unten (tippe "pwd" und "ls -a") oder klicke unten im Befehls-Lexikon auf einen beliebigen Befehl!',
    cwdBefore: vfs.home,
  });
}

function runCommandProgrammatic(cmdLine) {
  const cwdBefore = vfs.cwd;
  const res = shell.execute(cmdLine);
  res.cwdBefore = cwdBefore;
  appendTerminalEntry(cmdLine, res);
  if (res.ok && /^ls\s+.*-[a-zA-Z]*a/.test(cmdLine.trim())) showHidden = true;
  lastEffects = res.effects || [];
  renderAll();
}

const tour = new GuidedTour({
  storageKey: 'lern_suite_linux_tour_v1',
  steps: LINUX_TOUR_STEPS,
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
    if (key === 'demo_pwd_ls') {
      runCommandProgrammatic('pwd');
      runCommandProgrammatic('ls -a');
    } else if (key === 'demo_preview_cd') {
      setPromptInput('cd projekte/webapp');
    } else if (key === 'demo_mkdir_cp') {
      runCommandProgrammatic('mkdir -p ~/urlaub/2026/fotos');
      runCommandProgrammatic('cp ~/dokumente/notizen.txt ~/projekte/backup/');
    } else if (key === 'demo_pipe') {
      runCommandProgrammatic('grep ERROR ~/logs/server.log | wc -l');
    } else if (key === 'demo_archive') {
      setMainPracticeMode();
      runCommandProgrammatic('tar -czvf ~/projekte/backup/demo.tar.gz ~/dokumente');
      runCommandProgrammatic('tar -tzvf ~/projekte/backup/demo.tar.gz');
    }
  },
});

bindGlossaryModal({
  entries: LINUX_GLOSSARY,
  modalEl: document.getElementById('glossary-modal'),
  gridEl: document.getElementById('glossary-grid'),
  openBtn: document.getElementById('btn-glossary'),
  closeBtn: document.getElementById('gloss-close'),
});

window.addEventListener('storage', (ev) => {
  if (ev && ev.key !== null && ev.key !== STORAGE_KEY && ev.key !== GAMIFICATION_STORAGE_KEY) return;
  const latest = defaultProgress.getCompleted('linux');
  completedQuests.clear();
  for (const id of latest) completedQuests.add(id);
  defaultGamification.syncWithCompleted('linux', [...completedQuests]);
  renderQuests();
});

missionBoard = createMissionBoardModal({
  trainerId: 'linux',
  quests: QUESTS,
  getQuestKey: (q) => q.id,
  gamification: defaultGamification,
  onSelectQuest: (q) => {
    setMainPracticeMode();
    const card = elQuests.querySelector(`[data-quest-id="${q.id}"]`);
    card?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  },
  onReplayQuest: (q) => {
    setMainPracticeMode();
    resetSandboxWorkspace();
    const card = elQuests.querySelector(`[data-quest-id="${q.id}"]`);
    card?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    showSuiteToast(`Sandbox für ${q.ticketId} (${q.title}) frisch gestartet – hol dir 3 ★!`, 'info');
  },
  onResetProgress: () => {
    defaultProgress.resetTrainer('linux');
    defaultGamification.resetTrainer('linux');
    completedQuests.clear();
    resetSandboxWorkspace();
  },
});

hud = mountAdminHud({
  containerEl: document.getElementById('gamification-hud'),
  trainerId: 'linux',
  gamification: defaultGamification,
  onOpenBoard: (tab) => missionBoard.open(tab),
});

const layout = new TrainerLayoutManager('linux');
layout.attachResetButton(document.querySelector('.topbar-actions'));
layout.splitColumns(document.getElementById('linux-workspace'), { id: 'cols', defaults: [53, 47], minPx: 260 });
layout.splitRows(document.getElementById('linux-term-panel'), document.getElementById('linux-lexicon-panel'), {
  id: 'left_lexicon',
  resizeTarget: 'bottom',
  minTopPx: 150,
  minBottomPx: 110,
});
layout.splitRows(document.getElementById('linux-tree-panel'), document.getElementById('inspector'), {
  id: 'right_tree',
  resizeTarget: 'top',
  minTopPx: 140,
  minBottomPx: 80,
});
layout.splitRows(document.getElementById('inspector'), document.getElementById('linux-quests-panel'), {
  id: 'right_quests',
  resizeTarget: 'bottom',
  minTopPx: 75,
  minBottomPx: 95,
});
layout.attachMaximize(document.getElementById('linux-tree-panel'), document.getElementById('linux-tree-header'));

// Praxis vs. Archive & Kompression vs. Theorie & Medien Umschalter
const elMainWorkspace = document.getElementById('linux-workspace');
const elArchiveWorkspace = document.getElementById('linux-archive-workspace');
const elTheoryWorkspace = document.getElementById('linux-theory-workspace');
const elModeBar = document.getElementById('linux-mode-bar');
const theoryView = new TheoryView({
  subtabsEl: document.getElementById('theory-subtabs'),
  stageEl: document.getElementById('theory-stage'),
  manifestUrl: 'media/manifest.json',
});

let archiveLabMounted = false;

function setMainMode(mode) {
  elMainWorkspace.hidden = mode !== 'practice';
  elArchiveWorkspace.hidden = mode !== 'archives';
  elTheoryWorkspace.hidden = mode !== 'theory';
  for (const t of elModeBar.querySelectorAll('[data-main-mode]')) {
    t.classList.toggle('active', t.dataset.mainMode === mode);
  }
  if (mode === 'archives' && !archiveLabMounted) {
    mountArchiveLab({
      containerEl: elArchiveWorkspace,
      onRunInTerminal: (cmd) => {
        setMainPracticeMode();
        setPromptInput(cmd, true, { fromAssist: true });
      },
    });
    archiveLabMounted = true;
  } else if (mode === 'theory') {
    theoryView.ensureLoaded();
  }
}

function setMainPracticeMode() {
  setMainMode('practice');
}

elModeBar.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-main-mode]');
  if (!b) return;
  setMainMode(b.dataset.mainMode || 'practice');
});

renderLexicon();
showCommandDetail('cd', elCmdGrid.querySelector('.cmd-chip'));
printWelcome();
renderAll();
tour.render();
