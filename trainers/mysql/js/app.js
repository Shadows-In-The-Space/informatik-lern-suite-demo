import { defaultProgress } from '../../../shared/quest_tracker.js';
import { GuidedTour } from '../../../shared/tour_engine.js';
import { bindGlossaryModal } from '../../../shared/glossary.js';
import { TrainerLayoutManager } from '../../../shared/layout_manager.js';
import { mountTheoryMode } from '../../../shared/theory_view.js';
import { celebrateQuestSolved } from '../../../shared/suite_ux.js';
import { renderERSvg } from './er_svg.js';
import { MYSQL_GLOSSARY, MYSQL_QUESTS, MYSQL_TOUR_STEPS } from './mysql_content.js';
import { MySQLSandbox } from './sql_engine.js';

const sb = new MySQLSandbox();
const completedQuests = new Set(defaultProgress.getCompleted('mysql'));
const revealedHints = new Set();

let curPipeline = [];
let curPipeIdx = 0;

const elErBox = document.getElementById('er-box');
const elTablesStrip = document.getElementById('tables-strip');
const elSqlEditor = document.getElementById('sql-editor');
const elFeedback = document.getElementById('sql-feedback');
const elTxPill = document.getElementById('tx-pill');
const elPipeDesc = document.getElementById('pipe-desc');
const elPipeStepPill = document.getElementById('pipe-step-pill');
const elPipeTable = document.getElementById('pipe-table');
const elResTable = document.getElementById('result-table');
const elResCount = document.getElementById('res-count-pill');
const elQuests = document.getElementById('quests-list');
const elQuestProgress = document.getElementById('quest-progress');

const btnRunSql = document.getElementById('btn-run-sql');
const btnUndo = document.getElementById('btn-undo');
const btnReset = document.getElementById('btn-reset');
const btnPipePrev = document.getElementById('btn-pipe-prev');
const btnPipeNext = document.getElementById('btn-pipe-next');
const elQuickQueries = document.getElementById('quick-queries');

function buildDataTable(columns, rows) {
  if (!columns || columns.length === 0) {
    const p = document.createElement('p');
    p.className = 'muted';
    p.style.padding = '8px 10px';
    p.textContent = '(Keine Tabellenzeilen)';
    return p;
  }
  const tbl = document.createElement('table');
  tbl.className = 'data-table';
  const thead = document.createElement('thead');
  const htr = document.createElement('tr');
  for (const c of columns) {
    const th = document.createElement('th');
    th.textContent = c;
    htr.appendChild(th);
  }
  thead.appendChild(htr);
  tbl.appendChild(thead);

  const tbody = document.createElement('tbody');
  for (const r of rows) {
    const tr = document.createElement('tr');
    if (r.__excluded) tr.className = 'row-excluded';
    for (const c of columns) {
      const td = document.createElement('td');
      const v = r[c];
      if (v === null || v === undefined) {
        td.textContent = 'NULL';
        td.className = 'cell-null';
      } else {
        td.textContent = String(v);
      }
      tr.appendChild(td);
    }
    tbody.appendChild(tr);
  }
  tbl.appendChild(tbody);
  return tbl;
}

function renderLiveTables() {
  elTablesStrip.replaceChildren();
  for (const [name, t] of Object.entries(sb.db.tables)) {
    const card = document.createElement('div');
    card.className = 'mini-tbl-card';
    const title = document.createElement('div');
    title.className = 'mini-tbl-title';
    title.textContent = `${name} (${t.rows.length})`;
    card.append(title, buildDataTable(t.columns, t.rows));
    elTablesStrip.appendChild(card);
  }
}

function renderPipeline() {
  if (curPipeline.length === 0) {
    elPipeStepPill.textContent = '0 / 0';
    btnPipePrev.disabled = true;
    btnPipeNext.disabled = true;
    elPipeDesc.textContent = 'Führe eine SELECT-Abfrage aus, um hier jeden logischen Schritt (FROM → JOIN → WHERE → GROUP BY → SELECT) durchzuklicken!';
    elPipeTable.replaceChildren();
    return;
  }
  const st = curPipeline[curPipeIdx];
  elPipeStepPill.textContent = `${curPipeIdx + 1} / ${curPipeline.length}`;
  btnPipePrev.disabled = curPipeIdx === 0;
  btnPipeNext.disabled = curPipeIdx >= curPipeline.length - 1;
  elPipeDesc.textContent = `${st.stage}: ${st.desc}`;
  elPipeTable.replaceChildren(buildDataTable(st.columns, st.rows));
}

function renderQuests() {
  if (!(typeof tour !== 'undefined' && tour.isDemoRunning())) {
    let changed = false;
    for (const q of MYSQL_QUESTS) {
      if (!completedQuests.has(q.id) && q.check(sb)) {
        completedQuests.add(q.id);
        changed = true;
        celebrateQuestSolved('mysql', q.title, completedQuests.size, MYSQL_QUESTS.length);
      }
    }
    if (changed) defaultProgress.setCompleted('mysql', completedQuests);
  }
  elQuestProgress.textContent = `${completedQuests.size} / ${MYSQL_QUESTS.length} erledigt`;
  elQuests.replaceChildren();
  for (const q of MYSQL_QUESTS) {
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
  elTxPill.textContent = sb.txSnapshot ? '⚠️ Offene Transaktion (COMMIT / ROLLBACK)' : 'Auto-Commit aktiv';
  elErBox.replaceChildren(renderERSvg(sb));
  renderLiveTables();
  renderPipeline();
  renderQuests();
}

function runSql(sqlText) {
  elSqlEditor.value = sqlText;
  const res = sb.execute(sqlText);
  elFeedback.className = 'sql-feedback ' + (res.ok ? 'is-ok' : 'is-err');
  elFeedback.textContent = res.ok
    ? `${res.message}${res.coach ? ' · 💡 ' + res.coach : ''}`
    : `Fehler: ${res.error}${res.coach ? ' · 💡 ' + res.coach : ''}`;

  if (res.ok) {
    curPipeline = res.pipeline || [];
    curPipeIdx = curPipeline.length > 0 ? 0 : 0;
    elResCount.textContent = `${(res.rows || []).length} Zeilen`;
    elResTable.replaceChildren(buildDataTable(res.columns, res.rows));
  }
  renderAll();
}

btnRunSql.addEventListener('click', () => runSql(elSqlEditor.value));
elSqlEditor.addEventListener('keydown', (ev) => {
  if ((ev.ctrlKey || ev.metaKey) && ev.key === 'Enter') {
    ev.preventDefault();
    runSql(elSqlEditor.value);
  }
});

elQuickQueries.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-q]');
  if (b) runSql(b.dataset.q);
});

btnPipePrev.addEventListener('click', () => {
  curPipeIdx = Math.max(0, curPipeIdx - 1);
  renderPipeline();
});
btnPipeNext.addEventListener('click', () => {
  curPipeIdx = Math.min(curPipeline.length - 1, curPipeIdx + 1);
  renderPipeline();
});

btnUndo.addEventListener('click', () => {
  if (sb.undo()) renderAll();
});
btnReset.addEventListener('click', () => {
  sb.reset();
  curPipeline = [];
  curPipeIdx = 0;
  elResTable.replaceChildren();
  elFeedback.className = 'sql-feedback';
  elFeedback.textContent = 'Datenbank auf Schul-AGs Ausgangszustand zurückgesetzt.';
  renderAll();
});

const tour = new GuidedTour({
  storageKey: 'lern_suite_mysql_tour_v1',
  steps: MYSQL_TOUR_STEPS,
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
    if (key === 'demo_where_order') {
      runSql("SELECT name, klasse FROM Schueler WHERE klasse = '10a' ORDER BY name ASC LIMIT 2;");
    } else if (key === 'demo_left_join') {
      runSql('SELECT AG.titel, COUNT(Anmeldung.schueler_id) AS teilnehmer FROM AG LEFT JOIN Anmeldung ON AG.id = Anmeldung.ag_id GROUP BY AG.titel;');
    } else if (key === 'demo_fk_block') {
      runSql('INSERT INTO Anmeldung (schueler_id, ag_id) VALUES (4, 99);');
    } else if (key === 'demo_index') {
      runSql('CREATE INDEX idx_ag ON Anmeldung(ag_id);');
      runSql('EXPLAIN SELECT * FROM Anmeldung WHERE ag_id = 1;');
    }
  },
});

bindGlossaryModal({
  entries: MYSQL_GLOSSARY,
  modalEl: document.getElementById('glossary-modal'),
  gridEl: document.getElementById('glossary-grid'),
  openBtn: document.getElementById('btn-glossary'),
  closeBtn: document.getElementById('gloss-close'),
});

window.addEventListener('storage', () => {
  const latest = defaultProgress.getCompleted('mysql');
  completedQuests.clear();
  for (const id of latest) completedQuests.add(id);
  renderQuests();
});

const layout = new TrainerLayoutManager('mysql');
layout.attachResetButton(document.querySelector('.topbar-actions'));
layout.splitColumns(document.getElementById('sql-main'), { id: 'cols', defaults: [48, 52], minPx: 280 });
layout.splitRows(document.getElementById('sql-schema-panel'), document.getElementById('sql-editor-panel'), {
  id: 'left_editor',
  resizeTarget: 'bottom',
  minTopPx: 160,
  minBottomPx: 115,
});
layout.splitRows(document.getElementById('pipeline-panel'), document.getElementById('result-panel'), {
  id: 'right_pipe',
  resizeTarget: 'top',
  minTopPx: 120,
  minBottomPx: 100,
});
layout.splitRows(document.getElementById('result-panel'), document.getElementById('sql-quests-panel'), {
  id: 'right_quests',
  resizeTarget: 'bottom',
  minTopPx: 100,
  minBottomPx: 90,
});
layout.attachMaximize(document.getElementById('sql-schema-panel'), document.getElementById('sql-schema-header'));
layout.attachMaximize(document.getElementById('pipeline-panel'), document.getElementById('pipeline-header'));

mountTheoryMode({
  manifestUrl: 'media/manifest.json',
  practiceSelector: '#sql-main',
  practiceLabel: '🗄️ Praxis (SQL-Labor)',
  onModeChange: (m) => {
    if (m === 'theory') {
      layout.unmaximize();
      document.querySelectorAll('.tour-spotlight').forEach((el) => el.classList.remove('tour-spotlight'));
    } else {
      tour.render();
    }
  },
});

elSqlEditor.value = 'SELECT * FROM AG;';
renderAll();
tour.render();
