import { defaultProgress, SUITE_TRAINERS } from '../shared/quest_tracker.js';
import { mountGlobalControls, showSuiteToast } from '../shared/suite_ux.js';

const elGrid = document.getElementById('cards-grid');
const elOverallPill = document.getElementById('overall-pill');
const elOverallLabel = document.getElementById('overall-label');
const elOverallFill = document.getElementById('overall-fill');
const elStarter = document.getElementById('starter-banner');
const elFilters = document.getElementById('hub-filters');
const elSearch = document.getElementById('hub-search');
const btnResetAll = document.getElementById('btn-reset-all');
const btnExport = document.getElementById('btn-export-progress');
const btnImport = document.getElementById('btn-import-progress');
const fileImport = document.getElementById('file-import-progress');
const importModal = document.getElementById('import-modal');
const importPreviewText = document.getElementById('import-preview-text');
const importConfirm = document.getElementById('import-confirm');
const importCancel = document.getElementById('import-cancel');
const importCancel2 = document.getElementById('import-cancel-2');

const btnCert = document.getElementById('btn-certificate');
const certModal = document.getElementById('cert-modal');
const certClose = document.getElementById('cert-close');
const certName = document.getElementById('cert-name');
const certOrg = document.getElementById('cert-org');
const certScope = document.getElementById('cert-scope');
const certSheet = document.getElementById('cert-sheet');
const certPrintRoot = document.getElementById('cert-print-root');
const certPrintBtn = document.getElementById('cert-print');
const certDownloadMdBtn = document.getElementById('cert-download-md');

let activeFilter = 'all';
let searchQuery = '';
let pendingImport = null;
let resetArmTimer = null;
let resetArmed = false;

// Lightweight in-memory manifest cache so each Hub card shows exact included media badges
const mediaStatusByTrainer = new Map();

mountGlobalControls(document.getElementById('hub-topbar-actions'));

function readTheoryProgress(trainerId) {
  try {
    const raw = window.localStorage.getItem(`informatik_lern_suite_theory_v1_${trainerId}`);
    if (!raw) return { fcKnown: 0, quizCorrect: 0, quizAnswered: 0 };
    const parsed = JSON.parse(raw);
    const fcKnown = Array.isArray(parsed?.fcKnown) ? parsed.fcKnown.length : 0;
    const qa = parsed?.quizAnswers && typeof parsed.quizAnswers === 'object' ? Object.values(parsed.quizAnswers) : [];
    const quizAnswered = qa.length;
    const quizCorrect = qa.filter((a) => a && a.correct).length;
    return { fcKnown, quizCorrect, quizAnswered };
  } catch {
    return { fcKnown: 0, quizCorrect: 0, quizAnswered: 0 };
  }
}

async function loadMediaManifests() {
  await Promise.all(
    SUITE_TRAINERS.map(async (t) => {
      try {
        const res = await fetch(`trainers/${t.id}/media/manifest.json`);
        if (!res.ok) return;
        const manifest = await res.json();
        const m = manifest?.media || {};
        mediaStatusByTrainer.set(t.id, {
          video: m.video?.status === 'included',
          audio: m.audio?.status === 'included',
          poster: m.poster?.status === 'included',
          flashcards: m.flashcards?.status === 'included',
          quiz: m.quiz?.status === 'included',
        });
      } catch {
        // offline fallback without media pills
      }
    }),
  );
  renderHub();
}

function matchesFilter(t) {
  if (activeFilter === 'einstieg' && t.level !== 'Einstieg') return false;
  if (activeFilter === 'grundlagen' && t.category !== 'grundlagen') return false;
  if (activeFilter === 'ihk' && t.category !== 'ihk') return false;
  if (activeFilter === 'devops' && t.category !== 'devops') return false;
  if (activeFilter === 'ki' && t.category !== 'ki') return false;
  if (activeFilter === 'open' && t.doneCount >= t.totalQuests) return false;

  if (searchQuery) {
    const hay = `${t.title} ${t.plainDesc || ''} ${t.subtitle} ${t.metaphor} ${t.level}`.toLowerCase();
    if (!hay.includes(searchQuery)) return false;
  }
  return true;
}

function renderStarterBanner(summary) {
  if (!elStarter) return;
  elStarter.replaceChildren();

  const nextOpen = summary.trainers.find((t) => t.doneCount < t.totalQuests);
  const copy = document.createElement('div');
  copy.className = 'starter-copy';

  const strong = document.createElement('strong');
  const sub = document.createElement('span');

  if (!nextOpen) {
    strong.textContent = `🏆 Wahnsinn! Du hast alle ${summary.questTotal} Quests in allen 13 Apps gemeistert!`;
    sub.textContent = 'Du kannst jederzeit deinen druckbaren Lernnachweis oben erstellen, Quizzes wiederholen oder deinen Lernstand exportieren.';
    copy.append(strong, sub);
    elStarter.appendChild(copy);
    return;
  }

  const isBrandNew = summary.doneTotal === 0;
  strong.textContent = isBrandNew
    ? `🌟 Neu hier? Empfohlener Start #1: ${nextOpen.title}`
    : `🧭 Dein nächster empfohlener Schritt (#${nextOpen.order}): ${nextOpen.title}`;
  sub.textContent = nextOpen.plainDesc || nextOpen.subtitle;
  copy.append(strong, sub);

  const cta = document.createElement('a');
  cta.className = 'btn btn-primary';
  cta.style.textDecoration = 'none';
  cta.href = nextOpen.href;
  cta.textContent = nextOpen.doneCount > 0 ? 'Weiterlernen →' : 'Jetzt starten →';

  elStarter.append(copy, cta);
}

function makeMediaPill(label, cls = '') {
  const pill = document.createElement('span');
  pill.className = `tc-media-pill${cls ? ` ${cls}` : ''}`;
  pill.textContent = label;
  return pill;
}

function renderHub() {
  const summary = defaultProgress.getSummary();
  elOverallPill.textContent = `Gesamtfortschritt: ${summary.doneTotal} / ${summary.questTotal} Quests`;
  elOverallLabel.textContent = `${summary.overallPct} % abgeschlossen (${summary.doneTotal}/${summary.questTotal})`;
  elOverallFill.style.width = `${summary.overallPct}%`;

  renderStarterBanner(summary);

  elGrid.replaceChildren();
  const visible = summary.trainers.filter(matchesFilter);

  if (visible.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'muted';
    empty.textContent = 'Keine Lern-App passt zum aktuellen Filter oder Suchbegriff.';
    elGrid.appendChild(empty);
    return;
  }

  for (const t of visible) {
    const isComplete = t.doneCount >= t.totalQuests;
    const card = document.createElement('article');
    card.className = 'trainer-card' + (isComplete ? ' is-complete' : '');

    const head = document.createElement('div');
    head.className = 'tc-head';

    const badge = document.createElement('div');
    badge.className = 'tc-badge';
    badge.style.background = t.accent;
    badge.style.color = t.badgeFg || '#ffffff';
    badge.textContent = t.badge;

    const headTxt = document.createElement('div');
    headTxt.className = 'tc-head-txt';

    const titleRow = document.createElement('div');
    titleRow.className = 'tc-title-row';
    const num = document.createElement('span');
    num.className = 'tc-step-num';
    num.textContent = `#${t.order}`;
    const h3 = document.createElement('h3');
    h3.className = 'tc-title';
    h3.textContent = t.title;
    const lvl = document.createElement('span');
    lvl.className = 'tc-level';
    lvl.textContent = t.level || 'Aufbau';
    titleRow.append(num, h3, lvl);

    const meta = document.createElement('p');
    meta.className = 'tc-meta';
    meta.textContent = `Alltagsbild: ${t.metaphor}`;
    headTxt.append(titleRow, meta);
    head.append(badge, headTxt);

    const plain = document.createElement('p');
    plain.className = 'tc-plain';
    plain.textContent = t.plainDesc || t.subtitle;

    const desc = document.createElement('p');
    desc.className = 'tc-desc';
    desc.textContent = `Themen: ${t.subtitle}`;

    const mediaRow = document.createElement('div');
    mediaRow.className = 'tc-media-row';
    const ms = mediaStatusByTrainer.get(t.id);
    if (ms) {
      if (ms.video) mediaRow.appendChild(makeMediaPill('🎬 Video', 'is-rich'));
      if (ms.audio) mediaRow.appendChild(makeMediaPill('🎙️ Podcast', 'is-rich'));
      if (ms.poster) mediaRow.appendChild(makeMediaPill('🖼️ Poster', 'is-rich'));
      if (ms.flashcards) mediaRow.appendChild(makeMediaPill('🃏 Karten'));
      if (ms.quiz) mediaRow.appendChild(makeMediaPill('❓ Quiz'));
    }
    const tp = readTheoryProgress(t.id);
    if (tp.quizAnswered > 0) {
      mediaRow.appendChild(makeMediaPill(`Quiz: ${tp.quizCorrect}/${tp.quizAnswered} ✓`, 'is-theory-ok'));
    }
    if (tp.fcKnown > 0) {
      mediaRow.appendChild(makeMediaPill(`Karten: ${tp.fcKnown} gewusst`, 'is-theory-ok'));
    }

    const foot = document.createElement('div');
    foot.className = 'tc-foot';

    const progRow = document.createElement('div');
    progRow.className = 'tc-prog-row';
    const left = document.createElement('span');
    left.textContent = isComplete ? `✅ Alle ${t.totalQuests} Quests erledigt!` : `${t.doneCount} / ${t.totalQuests} Quests erledigt`;
    const right = document.createElement('span');
    right.textContent = `${t.pct} %`;
    progRow.append(left, right);

    const track = document.createElement('div');
    track.className = 'progress-track';
    const fill = document.createElement('div');
    fill.className = 'progress-fill';
    fill.style.width = `${t.pct}%`;
    track.appendChild(fill);

    const link = document.createElement('a');
    link.className = 'tc-open';
    link.href = t.href;
    link.textContent = isComplete ? 'Wiederholen / Quiz üben →' : (t.doneCount > 0 ? 'Weiter üben →' : 'Lern-App öffnen →');

    foot.append(progRow, track, link);
    if (mediaRow.childNodes.length > 0) {
      card.append(head, plain, desc, mediaRow, foot);
    } else {
      card.append(head, plain, desc, foot);
    }
    elGrid.appendChild(card);
  }
}

/* ---------- Printable Learning & EU AI Act Art. 4 Certificate ---------- */
function getCertificateData() {
  const summary = defaultProgress.getSummary();
  const scope = certScope?.value || 'all';
  const IHK_IDS = new Set(['numbers', 'network', 'programming', 'oop', 'mysql', 'crypto']);
  const AI_IDS = new Set(['ai-kompetenz', 'agentic-coding']);

  const trainers = summary.trainers.filter((t) => {
    if (scope === 'ai') return AI_IDS.has(t.id);
    if (scope === 'ihk') return IHK_IDS.has(t.id);
    return true;
  }).map((t) => ({
    ...t,
    theory: readTheoryProgress(t.id),
  }));

  const doneQuests = trainers.reduce((acc, t) => acc + t.doneCount, 0);
  const totalQuests = trainers.reduce((acc, t) => acc + t.totalQuests, 0);
  const pct = totalQuests > 0 ? Math.round((doneQuests / totalQuests) * 100) : 0;

  const titles = {
    all: 'Lernnachweis – Informatik Lern-Suite (13 Themen)',
    ai: 'Teilnahme- & Kompetenznachweis – KI-Kompetenz (EU AI Act Art. 4) & Agentic Coding',
    ihk: 'Prüfungsvorbereitungs-Nachweis – IHK AP1/AP2 Fokus',
  };

  return {
    scope,
    title: titles[scope] || titles.all,
    learnerName: (certName?.value || '').trim() || 'Teilnehmer/in (nicht angegeben)',
    orgName: (certOrg?.value || '').trim() || 'Selbststudium / Betriebliche Weiterbildung',
    dateStr: new Date().toLocaleDateString('de-DE', { year: 'numeric', month: '2-digit', day: '2-digit' }),
    doneQuests,
    totalQuests,
    pct,
    trainers,
  };
}

function buildCertificateNode(data) {
  const frag = document.createDocumentFragment();

  const head = document.createElement('div');
  head.className = 'cert-sheet-head';
  const headLeft = document.createElement('div');
  const h3 = document.createElement('h3');
  h3.textContent = data.title;
  const sub = document.createElement('p');
  sub.className = 'cert-sheet-sub';
  sub.textContent = '100 % lokal im Browser erstellt · Offline-Selbstlern-Protokoll (Informatik Lern-Suite)';
  headLeft.append(h3, sub);

  const scoreBox = document.createElement('strong');
  scoreBox.style.fontSize = '1.1rem';
  scoreBox.style.color = data.pct === 100 ? '#15803d' : '#1d4ed8';
  scoreBox.textContent = `${data.pct} % (${data.doneQuests}/${data.totalQuests} Quests)`;
  head.append(headLeft, scoreBox);

  const meta = document.createElement('div');
  meta.className = 'cert-sheet-meta';
  const m1 = document.createElement('span');
  m1.textContent = `Teilnehmer/in: ${data.learnerName}`;
  const m2 = document.createElement('span');
  m2.textContent = `Kurs / Organisation: ${data.orgName}`;
  const m3 = document.createElement('span');
  m3.textContent = `Datum: ${data.dateStr}`;
  meta.append(m1, m2, m3);

  const tbl = document.createElement('table');
  tbl.className = 'cert-sheet-table';
  const thead = document.createElement('thead');
  const htr = document.createElement('tr');
  for (const label of ['Modul', 'Praxis-Quests', 'Theorie-Quiz', 'Status']) {
    const th = document.createElement('th');
    th.textContent = label;
    htr.appendChild(th);
  }
  thead.appendChild(htr);

  const tbody = document.createElement('tbody');
  for (const t of data.trainers) {
    const tr = document.createElement('tr');
    const tdName = document.createElement('td');
    tdName.textContent = `#${t.order} ${t.title}`;
    const tdQ = document.createElement('td');
    tdQ.textContent = `${t.doneCount} / ${t.totalQuests} (${t.pct} %)`;
    const tdQz = document.createElement('td');
    tdQz.textContent = t.theory.quizAnswered > 0
      ? `${t.theory.quizCorrect} / ${t.theory.quizAnswered} richtig`
      : '–';
    const tdSt = document.createElement('td');
    tdSt.textContent = t.doneCount >= t.totalQuests ? '✅ Abgeschlossen' : (t.doneCount > 0 ? '🟡 In Bearbeitung' : '⬜ Offen');
    tr.append(tdName, tdQ, tdQz, tdSt);
    tbody.appendChild(tr);
  }
  tbl.append(thead, tbody);

  const note = document.createElement('p');
  note.className = 'cert-sheet-note';
  if (data.scope === 'ai') {
    note.textContent = 'Hinweis zu Art. 4 EU AI Act (Verordnung (EU) 2024/1689): Dieses Protokoll dokumentiert die durchgeführten praktischen Übungen zu Risikoklassen, DSGVO-Datenminimierung, Halluzinationen, Prompt-Injection-Abwehr, JSON, API-Key-Sicherheit, n8n-Automatisierung mit Human-in-the-Loop sowie sicheren CLI-Agenten-Sandboxes. Es dient als interne Lern-Dokumentation (kein behördliches Zertifikat).';
  } else {
    note.textContent = 'Dokumentationshinweis: Alle Fortschrittsdaten stammen aus dem lokalen Browser-Speicher dieses Geräts. Für eine dauerhafte Ablage kann dieser Nachweis direkt als PDF gedruckt oder als Markdown-Datei gespeichert werden.';
  }

  frag.append(head, meta, tbl, note);
  return frag;
}

function renderCertificate() {
  if (!certSheet) return;
  const data = getCertificateData();
  certSheet.replaceChildren(buildCertificateNode(data));
}

function buildCertificateMarkdown(data) {
  const lines = [
    `# ${data.title}`,
    '',
    `- **Teilnehmer/in:** ${data.learnerName}`,
    `- **Kurs / Organisation:** ${data.orgName}`,
    `- **Datum:** ${data.dateStr}`,
    `- **Gesamtfortschritt:** ${data.doneQuests} / ${data.totalQuests} Praxis-Quests (${data.pct} %)`,
    '',
    '| Modul | Praxis-Quests | Theorie-Quiz | Status |',
    '| :--- | :-: | :-: | :--- |',
  ];
  for (const t of data.trainers) {
    const qz = t.theory.quizAnswered > 0 ? `${t.theory.quizCorrect}/${t.theory.quizAnswered} richtig` : '–';
    const st = t.doneCount >= t.totalQuests ? 'Abgeschlossen' : (t.doneCount > 0 ? 'In Bearbeitung' : 'Offen');
    lines.push(`| #${t.order} ${t.title} | ${t.doneCount}/${t.totalQuests} (${t.pct} %) | ${qz} | ${st} |`);
  }
  lines.push('', '> Lokal erstellt mit der Informatik Lern-Suite (100 % offline, interne Lern-Dokumentation).');
  return lines.join('\n') + '\n';
}

btnCert?.addEventListener('click', () => {
  renderCertificate();
  certModal.showModal();
});
certClose?.addEventListener('click', () => certModal.close());
certModal?.addEventListener('click', (ev) => {
  if (ev.target === certModal) certModal.close();
});
certName?.addEventListener('input', renderCertificate);
certOrg?.addEventListener('input', renderCertificate);
certScope?.addEventListener('change', renderCertificate);

certDownloadMdBtn?.addEventListener('click', () => {
  const data = getCertificateData();
  const md = buildCertificateMarkdown(data);
  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `lernnachweis-${data.scope}-${new Date().toISOString().slice(0, 10)}.md`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showSuiteToast('📄 Lernnachweis als Markdown (.md) gespeichert!', 'ok');
});

certPrintBtn?.addEventListener('click', () => {
  if (!certPrintRoot) return;
  const data = getCertificateData();
  const sheet = document.createElement('article');
  sheet.className = 'cert-sheet';
  sheet.appendChild(buildCertificateNode(data));
  certPrintRoot.replaceChildren(sheet);
  document.body.classList.add('printing-cert');
  const cleanup = () => {
    document.body.classList.remove('printing-cert');
    certPrintRoot.replaceChildren();
    window.removeEventListener('afterprint', cleanup);
  };
  window.addEventListener('afterprint', cleanup);
  window.print();
  setTimeout(cleanup, 1500);
});

/* ---------- Filters, Search, Safe Reset, Export & Import ---------- */
elFilters?.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-filter]');
  if (!b) return;
  activeFilter = b.dataset.filter;
  for (const chip of elFilters.querySelectorAll('[data-filter]')) {
    chip.classList.toggle('active', chip === b);
  }
  renderHub();
});

elSearch?.addEventListener('input', () => {
  searchQuery = elSearch.value.trim().toLowerCase();
  renderHub();
});

function disarmReset() {
  resetArmed = false;
  clearTimeout(resetArmTimer);
  btnResetAll.textContent = '↺ Fortschritt zurücksetzen';
  btnResetAll.classList.remove('btn-primary');
}

btnResetAll.addEventListener('click', () => {
  if (!resetArmed) {
    resetArmed = true;
    btnResetAll.textContent = '⚠️ Wirklich alle Quests löschen? (Nochmal klicken)';
    btnResetAll.classList.add('btn-primary');
    resetArmTimer = setTimeout(disarmReset, 5000);
    return;
  }
  disarmReset();
  defaultProgress.resetAll();
  renderHub();
  showSuiteToast('↺ Gesamtfortschritt wurde sauber zurückgesetzt.', 'info');
});

btnExport?.addEventListener('click', () => {
  const json = defaultProgress.exportProgressJson();
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `informatik-lern-suite-fortschritt-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showSuiteToast('💾 Lernstand als JSON-Datei exportiert!', 'ok');
});

btnImport?.addEventListener('click', () => {
  fileImport.value = '';
  fileImport.click();
});

fileImport?.addEventListener('change', () => {
  const file = fileImport.files?.[0];
  if (!file) return;
  if (file.size > 65536) {
    showSuiteToast('❌ Datei ist zu groß (max. 64 KB).', 'warn');
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    const val = defaultProgress.validateImportProgressJson(String(reader.result || ''));
    if (!val.ok) {
      showSuiteToast(`❌ Import abgelehnt: ${val.error}`, 'warn', { durationMs: 5000 });
      return;
    }
    pendingImport = val;
    const p = val.preview;
    const ignoredNote = p.ignoredTrainers.length > 0
      ? ` (${p.ignoredTrainers.length} unbekannte Einträge wurden sicher ignoriert)`
      : '';
    importPreviewText.textContent = `Geprüfte Sicherung: ${p.totalQuestsImported} erledigte Quests aus ${p.trainersWithProgress} Trainern${ignoredNote}. Möchtest du diesen Lernstand jetzt übernehmen?`;
    importModal.showModal();
  };
  reader.readAsText(file);
});

const closeImport = () => {
  pendingImport = null;
  if (importModal.open) importModal.close();
};
importCancel?.addEventListener('click', closeImport);
importCancel2?.addEventListener('click', closeImport);
importModal?.addEventListener('click', (ev) => {
  if (ev.target === importModal) closeImport();
});
importConfirm?.addEventListener('click', () => {
  if (!pendingImport) return;
  const res = defaultProgress.applyValidatedImport(pendingImport);
  closeImport();
  if (res.ok) {
    renderHub();
    showSuiteToast('✅ Lernstand erfolgreich importiert!', 'ok');
  } else {
    showSuiteToast(`❌ ${res.error || 'Import fehlgeschlagen.'}`, 'warn', { durationMs: 5000 });
  }
});

window.addEventListener('focus', renderHub);
window.addEventListener('storage', renderHub);
renderHub();
loadMediaManifests();
