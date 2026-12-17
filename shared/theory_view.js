/**
 * Shared Offline Theory & Media Viewer for ALL Informatik Lern-Suite Trainers.
 * - Pure DOM construction (zero innerHTML, element-whitelisted Markdown renderer)
 * - Manifest-driven (trainers/<id>/media/manifest.json)
 * - Supports both Standard (all 7 media) and Lite (no MP4/M4A, zero 404s)
 * - Lazy-loaded with coalesced ensureLoaded(), preload="none" for video/audio
 */

import {
  validateFlashcards,
  validateManifest,
  validateMarkdownSheet,
  validateMindmap,
  validateQuiz,
} from './media_validator.js';

const BRANCH_COLORS = ['#38bdf8', '#34d399', '#fbbf24', '#c084fc', '#fb923c', '#f472b6', '#2dd4bf', '#f87171', '#60a5fa'];

function appendFormattedInline(parent, text) {
  const str = String(text || '');
  const parts = str.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g);
  for (const part of parts) {
    if (!part) continue;
    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      const c = document.createElement('code');
      c.textContent = part.slice(1, -1);
      parent.appendChild(c);
    } else if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
      const s = document.createElement('strong');
      s.textContent = part.slice(2, -2);
      parent.appendChild(s);
    } else if (part.startsWith('*') && part.endsWith('*') && part.length >= 2) {
      const em = document.createElement('em');
      em.textContent = part.slice(1, -1);
      parent.appendChild(em);
    } else {
      parent.appendChild(document.createTextNode(part));
    }
  }
}

export function renderMarkdownSafe(md) {
  const root = document.createElement('div');
  root.className = 'sheet-doc';
  const lines = String(md || '').split(/\r?\n/);
  let i = 0;

  while (i < lines.length) {
    const trimmed = lines[i].trim();
    if (!trimmed || trimmed === '---') {
      i += 1;
      continue;
    }

    if (trimmed.startsWith('```')) {
      i += 1;
      const codeLines = [];
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1;
      const pre = document.createElement('pre');
      const code = document.createElement('code');
      code.textContent = codeLines.join('\n');
      pre.appendChild(code);
      root.appendChild(pre);
      continue;
    }

    if (trimmed.startsWith('|') && i + 1 < lines.length && /^\|\s*:?-/.test(lines[i + 1].trim())) {
      const wrap = document.createElement('div');
      wrap.className = 'sheet-table-wrap';
      const tbl = document.createElement('table');
      tbl.className = 'sheet-table';
      const splitRow = (line) =>
        line
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split(/(?<!\\)\|/)
          .map((c) => c.replace(/\\\|/g, '|').trim());

      const thead = document.createElement('thead');
      const htr = document.createElement('tr');
      for (const h of splitRow(lines[i])) {
        const th = document.createElement('th');
        appendFormattedInline(th, h);
        htr.appendChild(th);
      }
      thead.appendChild(htr);
      i += 2;

      const tbody = document.createElement('tbody');
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        const tr = document.createElement('tr');
        for (const cell of splitRow(lines[i])) {
          const td = document.createElement('td');
          appendFormattedInline(td, cell);
          tr.appendChild(td);
        }
        tbody.appendChild(tr);
        i += 1;
      }
      tbl.append(thead, tbody);
      wrap.appendChild(tbl);
      root.appendChild(wrap);
      continue;
    }

    if (trimmed.startsWith('> ')) {
      const bq = document.createElement('blockquote');
      const bqLines = [];
      while (i < lines.length && lines[i].trim().startsWith('> ')) {
        bqLines.push(lines[i].trim().slice(2));
        i += 1;
      }
      appendFormattedInline(bq, bqLines.join(' '));
      root.appendChild(bq);
      continue;
    }

    if (trimmed.startsWith('### ')) {
      const h = document.createElement('h3');
      appendFormattedInline(h, trimmed.slice(4));
      root.appendChild(h);
      i += 1;
      continue;
    }
    if (trimmed.startsWith('## ')) {
      const h = document.createElement('h2');
      appendFormattedInline(h, trimmed.slice(3));
      root.appendChild(h);
      i += 1;
      continue;
    }
    if (trimmed.startsWith('# ')) {
      const h = document.createElement('h1');
      appendFormattedInline(h, trimmed.slice(2));
      root.appendChild(h);
      i += 1;
      continue;
    }

    if (/^[*-]\s+/.test(trimmed)) {
      const ul = document.createElement('ul');
      while (i < lines.length && /^\s*[*-]\s+/.test(lines[i])) {
        const li = document.createElement('li');
        appendFormattedInline(li, lines[i].trim().replace(/^[*-]\s+/, ''));
        ul.appendChild(li);
        i += 1;
      }
      root.appendChild(ul);
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const ol = document.createElement('ol');
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        const li = document.createElement('li');
        appendFormattedInline(li, lines[i].trim().replace(/^\d+\.\s+/, ''));
        ol.appendChild(li);
        i += 1;
      }
      root.appendChild(ol);
      continue;
    }

    const p = document.createElement('p');
    appendFormattedInline(p, trimmed);
    root.appendChild(p);
    i += 1;
  }
  return root;
}

function baseDirOf(manifestUrl) {
  const idx = manifestUrl.lastIndexOf('/');
  return idx >= 0 ? manifestUrl.slice(0, idx + 1) : '';
}

export class TheoryView {
  constructor({ subtabsEl, stageEl, manifestUrl = 'media/manifest.json' }) {
    this.subtabsEl = subtabsEl;
    this.stageEl = stageEl;
    this.manifestUrl = manifestUrl;
    this.mediaBase = baseDirOf(manifestUrl);
    this.activeSub = 'media';
    this.loadPromise = null;
    this.manifest = null;
    this.manifestError = null;
    this.data = {
      mindmap: null,
      mindmapError: null,
      flashcards: [],
      flashcardsError: null,
      quiz: [],
      quizError: null,
      sheetMd: '',
      sheetError: null,
    };

    this.fcOrder = [];
    this.fcIdx = 0;
    this.fcFlipped = false;
    this.fcOnlyUnknown = false;
    this.fcKnown = new Set();
    this.quizAnswers = new Map();
    this.quizDrafts = new Map();
    this.quizHints = new Set();
    this.posterZoom = false;

    this.subtabsEl.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-sub]');
      if (!b) return;
      this.activeSub = b.dataset.sub;
      this.updateSubtabButtons();
      this.render();
    });

    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', (ev) => {
        if (this.activeSub !== 'flashcards' || !this.stageEl || this.stageEl.closest('[hidden]')) return;
        const tag = ev.target?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        if ((tag === 'BUTTON' || tag === 'A') && !ev.target.classList.contains('fc-card')) return;
        const deck = this._getActiveFlashcardOrder();
        if (deck.length === 0) return;
        if (ev.key === ' ') {
          ev.preventDefault();
          this.fcFlipped = !this.fcFlipped;
          this.render();
        } else if (ev.key === 'ArrowRight') {
          ev.preventDefault();
          this.fcIdx = Math.min(deck.length - 1, this.fcIdx + 1);
          this.fcFlipped = false;
          this.render();
        } else if (ev.key === 'ArrowLeft') {
          ev.preventDefault();
          this.fcIdx = Math.max(0, this.fcIdx - 1);
          this.fcFlipped = false;
          this.render();
        } else if (ev.key === 'k' || ev.key === 'K') {
          ev.preventDefault();
          const cardId = deck[this.fcIdx];
          if (this.fcKnown.has(cardId)) this.fcKnown.delete(cardId);
          else this.fcKnown.add(cardId);
          this._saveTheoryProgress();
          this.render();
        }
      });
    }
  }

  _storageKey() {
    return `informatik_lern_suite_theory_v1_${this.manifest?.trainerId || 'unknown'}`;
  }

  _loadTheoryProgress() {
    try {
      const raw = window.localStorage.getItem(this._storageKey());
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed?.fcKnown)) {
        for (const id of parsed.fcKnown) {
          if (Number.isInteger(id) && id >= 0 && id < this.data.flashcards.length) {
            this.fcKnown.add(id);
          }
        }
      }
      if (parsed?.quizAnswers && typeof parsed.quizAnswers === 'object') {
        for (const [k, v] of Object.entries(parsed.quizAnswers)) {
          const idx = Number(k);
          if (Number.isInteger(idx) && idx >= 0 && idx < this.data.quiz.length && v && typeof v === 'object') {
            this.quizAnswers.set(idx, v);
          }
        }
      }
    } catch {
      // ignore corrupted storage
    }
  }

  _saveTheoryProgress() {
    try {
      const qa = {};
      for (const [k, v] of this.quizAnswers.entries()) qa[String(k)] = v;
      window.localStorage.setItem(this._storageKey(), JSON.stringify({
        version: 1,
        fcKnown: [...this.fcKnown],
        quizAnswers: qa,
      }));
    } catch {
      // ignore quota errors
    }
  }

  _getActiveFlashcardOrder() {
    if (!this.fcOnlyUnknown) return this.fcOrder;
    return this.fcOrder.filter((id) => !this.fcKnown.has(id));
  }

  ensureLoaded() {
    if (this.loadPromise) return this.loadPromise;
    this.loadPromise = this._loadAll();
    return this.loadPromise;
  }

  async _loadAll() {
    const rawManifest = await fetch(this.manifestUrl).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    const mVal = validateManifest(rawManifest);
    if (!mVal.ok) {
      this.manifestError = mVal.error;
      this.render();
      return;
    }
    this.manifest = mVal.data;
    const m = this.manifest.media;

    const loadJson = (entry) => (entry.status === 'included' && entry.file
      ? fetch(this.mediaBase + entry.file).then((r) => (r.ok ? r.json() : null)).catch(() => null)
      : Promise.resolve(null));
    const loadText = (entry) => (entry.status === 'included' && entry.file
      ? fetch(this.mediaBase + entry.file).then((r) => (r.ok ? r.text() : '')).catch(() => '')
      : Promise.resolve(''));

    const [mmRaw, fcRaw, qzRaw, mdRaw] = await Promise.all([
      loadJson(m.mindmap),
      loadJson(m.flashcards),
      loadJson(m.quiz),
      loadText(m.sheet),
    ]);

    const pendingMsg = 'Dieses Zusatzmedium wird noch vorbereitet – Mindmap, Lernkarten, Quiz & Spickzettel stehen dir bereits komplett offline bereit!';

    if (m.mindmap.status === 'pending') {
      this.data.mindmap = null;
      this.data.mindmapError = pendingMsg;
    } else {
      const mmVal = validateMindmap(mmRaw);
      this.data.mindmap = mmVal.ok ? mmVal.data : null;
      this.data.mindmapError = mmVal.ok ? null : mmVal.error;
    }

    if (m.flashcards.status === 'pending') {
      this.data.flashcards = [];
      this.data.flashcardsError = pendingMsg;
    } else {
      const fcVal = validateFlashcards(fcRaw);
      this.data.flashcards = fcVal.ok
        ? fcVal.data.cards.map((c, idx) => ({ id: idx, front: c.front, back: c.back }))
        : [];
      this.data.flashcardsError = fcVal.ok ? null : fcVal.error;
    }
    this.fcOrder = this.data.flashcards.map((c) => c.id);

    if (m.quiz.status === 'pending') {
      this.data.quiz = [];
      this.data.quizError = pendingMsg;
    } else {
      const qzVal = validateQuiz(qzRaw);
      this.data.quiz = qzVal.ok ? qzVal.data.questions : [];
      this.data.quizError = qzVal.ok ? null : qzVal.error;
    }

    if (m.sheet.status === 'pending') {
      this.data.sheetMd = '';
      this.data.sheetError = pendingMsg;
    } else {
      const mdVal = validateMarkdownSheet(mdRaw);
      this.data.sheetMd = mdVal.ok ? mdVal.text : '';
      this.data.sheetError = mdVal.ok ? null : mdVal.error;
    }

    this._loadTheoryProgress();

    // Dynamically update subtab labels & pending styling
    const mediaReady = m.video.status === 'included' || m.audio.status === 'included';
    const subAvailability = {
      media: mediaReady,
      mindmap: m.mindmap.status === 'included' && Boolean(this.data.mindmap),
      flashcards: m.flashcards.status === 'included' && this.data.flashcards.length > 0,
      quiz: m.quiz.status === 'included' && this.data.quiz.length > 0,
      poster: m.poster.status === 'included',
      sheet: m.sheet.status === 'included' && Boolean(this.data.sheetMd),
    };

    const sheetBtn = this.subtabsEl.querySelector('[data-sub="sheet"]');
    if (sheetBtn && this.manifest.sheetTabLabel) {
      sheetBtn.textContent = this.manifest.sheetTabLabel;
    }
    const fcBtn = this.subtabsEl.querySelector('[data-sub="flashcards"]');
    if (fcBtn) {
      fcBtn.textContent = this.data.flashcards.length > 0
        ? `🃏 Lernkarten (${this.data.flashcards.length})`
        : '🃏 Lernkarten (Bald)';
    }
    const qzBtn = this.subtabsEl.querySelector('[data-sub="quiz"]');
    if (qzBtn) {
      qzBtn.textContent = this.data.quiz.length > 0
        ? `❓ Quiz (${this.data.quiz.length} Fragen)`
        : '❓ Quiz (Bald)';
    }
    const mediaBtn = this.subtabsEl.querySelector('[data-sub="media"]');
    if (mediaBtn && !mediaReady) {
      mediaBtn.textContent = '🎬 Video & 🎙️ Podcast (Bald)';
    }
    const posterBtn = this.subtabsEl.querySelector('[data-sub="poster"]');
    if (posterBtn && m.poster.status === 'pending') {
      posterBtn.textContent = '🖼️ Poster (Bald)';
    }

    for (const [subId, isReady] of Object.entries(subAvailability)) {
      const btn = this.subtabsEl.querySelector(`[data-sub="${subId}"]`);
      if (btn) btn.classList.toggle('is-pending', !isReady);
    }

    // Smart default: if active subtab is unavailable (e.g., media is pending), jump to first available tab!
    if (!subAvailability[this.activeSub]) {
      const preferredOrder = ['sheet', 'mindmap', 'flashcards', 'quiz', 'poster', 'media'];
      const firstReady = preferredOrder.find((id) => subAvailability[id]);
      if (firstReady) this.activeSub = firstReady;
      this.updateSubtabButtons();
    }

    this.render();
  }

  updateSubtabButtons() {
    for (const b of this.subtabsEl.querySelectorAll('[data-sub]')) {
      b.classList.toggle('active', b.dataset.sub === this.activeSub);
    }
  }

  render() {
    this.stageEl.replaceChildren();
    if (this.manifestError) {
      this.renderErrorNotice(`Medien-Manifest ungültig: ${this.manifestError}`);
      return;
    }
    if (!this.manifest) {
      const p = document.createElement('p');
      p.className = 'muted';
      p.textContent = 'Lade Theorie- & Medienpaket…';
      this.stageEl.appendChild(p);
      return;
    }
    if (this.activeSub === 'media') this.renderMedia();
    else if (this.activeSub === 'mindmap') this.renderMindmap();
    else if (this.activeSub === 'flashcards') this.renderFlashcards();
    else if (this.activeSub === 'quiz') this.renderQuiz();
    else if (this.activeSub === 'poster') this.renderPoster();
    else if (this.activeSub === 'sheet') this.renderSheet();
  }

  renderErrorNotice(msg) {
    const p = document.createElement('p');
    p.className = 'muted';
    p.textContent = `Hinweis: ${msg || 'Medium konnte nicht geladen werden.'}`;
    this.stageEl.appendChild(p);
  }

  renderMedia() {
    const grid = document.createElement('div');
    grid.className = 'media-grid';
    const { video: vMeta, audio: aMeta } = this.manifest.media;

    // Video Card
    const vCard = document.createElement('div');
    vCard.className = 'media-card';
    const vh = document.createElement('h2');
    vh.textContent = `🎬 ${vMeta.title}`;
    const vp = document.createElement('p');
    vp.textContent = vMeta.description || 'Ruhiges Erklärvideo für Einsteiger – Schritt für Schritt erklärt.';
    vCard.append(vh, vp);

    if (vMeta.status === 'pending') {
      const note = document.createElement('p');
      note.className = 'muted';
      note.textContent = '⏳ Das Erklärvideo für dieses Thema wird noch vorbereitet. Mindmap, Lernkarten, Quiz & Spickzettel kannst du bereits direkt oben nutzen!';
      vCard.appendChild(note);
    } else if (vMeta.status === 'standard_only' || !vMeta.file) {
      const note = document.createElement('p');
      note.className = 'muted';
      note.textContent = '📦 Im Standard-Auslieferungspaket enthalten (Lite-Paket spart Video-Speicherplatz – Mindmap, Lernkarten, Quiz, Poster & Spickzettel stehen vollständig bereit!).';
      vCard.appendChild(note);
    } else {
      const video = document.createElement('video');
      video.className = 'theory-video';
      video.controls = true;
      video.preload = 'none';
      video.src = this.mediaBase + vMeta.file;
      const vErr = document.createElement('p');
      vErr.style.color = '#fde68a';
      vErr.hidden = true;
      vErr.textContent = `Das Video (${vMeta.file}) konnte lokal nicht geladen werden.`;
      video.addEventListener('error', () => { vErr.hidden = false; });

      const vDl = document.createElement('a');
      vDl.className = 'btn btn-mini';
      vDl.style.alignSelf = 'flex-start';
      vDl.style.textDecoration = 'none';
      vDl.href = this.mediaBase + vMeta.file;
      vDl.download = vMeta.downloadName;
      vDl.textContent = '⬇ Video herunterladen (.mp4)';
      vCard.append(video, vErr, vDl);
    }

    // Podcast Card
    const aCard = document.createElement('div');
    aCard.className = 'media-card';
    const ah = document.createElement('h2');
    ah.textContent = `🎙️ ${aMeta.title}`;
    const ap = document.createElement('p');
    ap.textContent = aMeta.description || 'Lockerer, alltagsnaher Lern-Podcast zum Anhören nebenbei.';
    aCard.append(ah, ap);

    if (aMeta.status === 'pending') {
      const note = document.createElement('p');
      note.className = 'muted';
      note.textContent = '⏳ Der Lern-Podcast für dieses Thema wird noch vorbereitet.';
      aCard.appendChild(note);
    } else if (aMeta.status === 'standard_only' || !aMeta.file) {
      const note = document.createElement('p');
      note.className = 'muted';
      note.textContent = '📦 Im Standard-Auslieferungspaket enthalten (Lite-Paket ohne Audio-Datei).';
      aCard.appendChild(note);
    } else {
      const audio = document.createElement('audio');
      audio.className = 'theory-audio';
      audio.controls = true;
      audio.preload = 'none';
      audio.src = this.mediaBase + aMeta.file;
      const aErr = document.createElement('p');
      aErr.style.color = '#fde68a';
      aErr.hidden = true;
      aErr.textContent = `Der Podcast (${aMeta.file}) konnte lokal nicht geladen werden.`;
      audio.addEventListener('error', () => { aErr.hidden = false; });

      const aDl = document.createElement('a');
      aDl.className = 'btn btn-mini';
      aDl.style.alignSelf = 'flex-start';
      aDl.style.textDecoration = 'none';
      aDl.href = this.mediaBase + aMeta.file;
      aDl.download = aMeta.downloadName;
      aDl.textContent = '⬇ Podcast herunterladen (.m4a)';
      aCard.append(audio, aErr, aDl);
    }

    const tip = document.createElement('p');
    tip.textContent = `💡 ${this.manifest.tipText}`;
    aCard.appendChild(tip);

    grid.append(vCard, aCard);
    this.stageEl.appendChild(grid);
  }

  renderMindmap() {
    if (this.data.mindmapError || !this.data.mindmap) {
      this.renderErrorNotice(this.data.mindmapError || 'Mindmap nicht verfügbar.');
      return;
    }
    const mm = this.data.mindmap;
    const branches = Array.isArray(mm.children) ? mm.children : [];

    const bar = document.createElement('div');
    bar.className = 'mm-toolbar';
    const title = document.createElement('strong');
    title.textContent = `🧠 ${mm.name} (${branches.length} Themenbereiche)`;
    const btnOpen = document.createElement('button');
    btnOpen.type = 'button';
    btnOpen.className = 'btn btn-mini';
    btnOpen.textContent = 'Alle aufklappen';
    const btnClose = document.createElement('button');
    btnClose.type = 'button';
    btnClose.className = 'btn btn-mini';
    btnClose.textContent = 'Alle zuklappen';
    bar.append(title, btnOpen, btnClose);

    const grid = document.createElement('div');
    grid.className = 'mm-branches';

    const buildNode = (node) => {
      if (!Array.isArray(node.children) || node.children.length === 0) {
        const leaf = document.createElement('div');
        leaf.className = 'mm-leaf';
        leaf.textContent = node.name;
        return leaf;
      }
      const det = document.createElement('details');
      det.className = 'mm-details';
      const sum = document.createElement('summary');
      sum.textContent = node.name;
      det.appendChild(sum);
      const sub = document.createElement('div');
      sub.className = 'mm-sub';
      for (const ch of node.children) sub.appendChild(buildNode(ch));
      det.appendChild(sub);
      return det;
    };

    branches.forEach((b, idx) => {
      const card = document.createElement('details');
      card.className = 'mm-branch-card';
      card.open = idx < 3;
      card.style.borderTopColor = BRANCH_COLORS[idx % BRANCH_COLORS.length];
      const sum = document.createElement('summary');
      sum.className = 'mm-branch-title';
      sum.textContent = b.name;
      card.appendChild(sum);
      const body = document.createElement('div');
      body.className = 'mm-branch-body';
      for (const ch of b.children || []) body.appendChild(buildNode(ch));
      card.appendChild(body);
      grid.appendChild(card);
    });

    btnOpen.addEventListener('click', () => {
      for (const d of grid.querySelectorAll('details')) d.open = true;
    });
    btnClose.addEventListener('click', () => {
      for (const d of grid.querySelectorAll('details')) d.open = false;
    });

    this.stageEl.append(bar, grid);
  }

  renderFlashcards() {
    if (this.data.flashcardsError || this.data.flashcards.length === 0) {
      this.renderErrorNotice(this.data.flashcardsError || 'Keine Lernkarten verfügbar.');
      return;
    }

    const activeDeck = this._getActiveFlashcardOrder();
    const totalAll = this.fcOrder.length;
    const total = activeDeck.length;

    const wrap = document.createElement('div');
    wrap.className = 'fc-wrap';

    const top = document.createElement('div');
    top.className = 'fc-top';
    const progress = document.createElement('span');
    progress.className = 'pill';
    progress.textContent = total > 0
      ? `Karte ${Math.min(this.fcIdx + 1, total)} / ${total} · Gewusst: ${this.fcKnown.size} / ${totalAll}`
      : `🎉 Alle ${totalAll} Lernkarten gewusst!`;

    const actions = document.createElement('div');
    actions.style.display = 'flex';
    actions.style.gap = '6px';
    actions.style.flexWrap = 'wrap';

    const btnUnknown = document.createElement('button');
    btnUnknown.type = 'button';
    btnUnknown.className = 'btn btn-mini' + (this.fcOnlyUnknown ? ' btn-primary' : '');
    btnUnknown.textContent = this.fcOnlyUnknown ? '🔁 Alle Karten zeigen' : '🎯 Nur unsichere üben';
    btnUnknown.addEventListener('click', () => {
      this.fcOnlyUnknown = !this.fcOnlyUnknown;
      this.fcIdx = 0;
      this.fcFlipped = false;
      this.render();
    });

    const btnShuffle = document.createElement('button');
    btnShuffle.type = 'button';
    btnShuffle.className = 'btn btn-mini';
    btnShuffle.textContent = '🔀 Mischen';
    btnShuffle.addEventListener('click', () => {
      for (let i = this.fcOrder.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [this.fcOrder[i], this.fcOrder[j]] = [this.fcOrder[j], this.fcOrder[i]];
      }
      this.fcIdx = 0;
      this.fcFlipped = false;
      this.render();
    });

    const btnResetFc = document.createElement('button');
    btnResetFc.type = 'button';
    btnResetFc.className = 'btn btn-mini';
    btnResetFc.textContent = '↺ Zurücksetzen';
    btnResetFc.addEventListener('click', () => {
      this.fcKnown.clear();
      this.fcOnlyUnknown = false;
      this.fcIdx = 0;
      this.fcFlipped = false;
      this._saveTheoryProgress();
      this.render();
    });

    actions.append(btnUnknown, btnShuffle, btnResetFc);
    top.append(progress, actions);
    wrap.appendChild(top);

    if (total === 0) {
      const done = document.createElement('div');
      done.className = 'q-summary-banner';
      done.textContent = `🏆 Stark! Du hast alle ${totalAll} Lernkarten als gewusst markiert. Klicke auf „Alle Karten zeigen“ oder „Zurücksetzen“, um sie erneut zu wiederholen.`;
      wrap.appendChild(done);
      this.stageEl.appendChild(wrap);
      return;
    }

    if (this.fcIdx >= total) this.fcIdx = 0;
    const cardId = activeDeck[this.fcIdx];
    const card = this.data.flashcards[cardId];

    const box = document.createElement('button');
    box.type = 'button';
    box.className = 'fc-card' + (this.fcFlipped ? ' is-flipped is-back' : '');
    const sideLabel = document.createElement('div');
    sideLabel.className = 'fc-side-label';
    sideLabel.textContent = this.fcFlipped ? '💡 Antwort (Klicken oder Leertaste)' : '❓ Frage (Klicken oder Leertaste)';
    const text = document.createElement('div');
    text.className = 'fc-text';
    appendFormattedInline(text, this.fcFlipped ? card.back : card.front);
    box.append(sideLabel, text);
    box.addEventListener('click', () => {
      this.fcFlipped = !this.fcFlipped;
      this.render();
    });

    const controls = document.createElement('div');
    controls.className = 'fc-controls';
    const prev = document.createElement('button');
    prev.type = 'button';
    prev.className = 'btn';
    prev.textContent = '← Vorherige';
    prev.disabled = this.fcIdx === 0;
    prev.addEventListener('click', () => {
      this.fcIdx = Math.max(0, this.fcIdx - 1);
      this.fcFlipped = false;
      this.render();
    });

    const known = document.createElement('button');
    known.type = 'button';
    known.className = 'btn ' + (this.fcKnown.has(cardId) ? 'btn-primary' : '');
    known.textContent = this.fcKnown.has(cardId) ? '✅ Gewusst!' : '✓ Als gewusst markieren (K)';
    known.addEventListener('click', () => {
      if (this.fcKnown.has(cardId)) this.fcKnown.delete(cardId);
      else this.fcKnown.add(cardId);
      this._saveTheoryProgress();
      this.render();
    });

    const next = document.createElement('button');
    next.type = 'button';
    next.className = 'btn btn-primary';
    next.textContent = 'Nächste →';
    next.disabled = this.fcIdx >= total - 1;
    next.addEventListener('click', () => {
      this.fcIdx = Math.min(total - 1, this.fcIdx + 1);
      this.fcFlipped = false;
      this.render();
    });

    controls.append(prev, known, next);
    const kbd = document.createElement('div');
    kbd.className = 'fc-kbd-hint';
    kbd.textContent = 'Tastatur: Leertaste = Umdrehen · ← / → = Blättern · K = Gewusst · Fortschritt wird automatisch gespeichert';
    wrap.append(box, controls, kbd);
    this.stageEl.appendChild(wrap);
  }

  renderQuiz() {
    if (this.data.quizError || this.data.quiz.length === 0) {
      this.renderErrorNotice(this.data.quizError || 'Quiz nicht verfügbar.');
      return;
    }

    const wrap = document.createElement('div');
    wrap.className = 'quiz-wrap';

    const answeredCount = [...this.quizAnswers.values()].filter((a) => (
      a.chosen !== undefined || a.checked || a.text !== undefined || a.rated
    )).length;
    const correctCount = [...this.quizAnswers.values()].filter((a) => a.correct).length;
    const bar = document.createElement('div');
    bar.className = 'mm-toolbar';
    const score = document.createElement('strong');
    score.textContent = `❓ ${this.manifest.media.quiz.title}: ${correctCount} / ${this.data.quiz.length} richtig (${answeredCount} beantwortet)`;
    const btnReset = document.createElement('button');
    btnReset.type = 'button';
    btnReset.className = 'btn btn-mini';
    btnReset.textContent = '↺ Quiz zurücksetzen';
    btnReset.addEventListener('click', () => {
      this.quizAnswers.clear();
      this.quizDrafts.clear();
      this.quizHints.clear();
      this._saveTheoryProgress();
      this.render();
    });
    bar.append(score, btnReset);
    wrap.appendChild(bar);

    if (answeredCount >= this.data.quiz.length && this.data.quiz.length > 0) {
      const pct = Math.round((correctCount / this.data.quiz.length) * 100);
      const banner = document.createElement('div');
      banner.className = 'q-summary-banner';
      banner.textContent = pct >= 80
        ? `🏆 Quiz geschafft: ${correctCount} / ${this.data.quiz.length} richtig (${pct} %) – richtig stark!`
        : `📘 Quiz abgeschlossen: ${correctCount} / ${this.data.quiz.length} richtig (${pct} %) – schau dir die Erklärungen an und probier es gleich noch einmal!`;
      wrap.appendChild(banner);
    }

    this.data.quiz.forEach((q, qIdx) => {
      const ans = this.quizAnswers.get(qIdx);
      const isEvaluated = ans && (ans.chosen !== undefined || ans.checked || ans.text !== undefined || ans.rated);
      const card = document.createElement('div');
      card.className = 'q-card' + (isEvaluated ? (ans.correct ? ' is-ok' : ' is-bad') : '');
      const qTitle = document.createElement('div');
      qTitle.className = 'q-title';
      appendFormattedInline(qTitle, `${qIdx + 1}. ${q.question}`);
      card.appendChild(qTitle);

      if (q.hint) {
        const hintBtn = document.createElement('button');
        hintBtn.type = 'button';
        hintBtn.className = 'btn btn-mini';
        hintBtn.textContent = this.quizHints.has(qIdx) ? '💡 Tipp ausblenden' : '💡 Tipp anzeigen';
        hintBtn.addEventListener('click', () => {
          if (this.quizHints.has(qIdx)) this.quizHints.delete(qIdx);
          else this.quizHints.add(qIdx);
          this.render();
        });
        card.appendChild(hintBtn);
        if (this.quizHints.has(qIdx)) {
          const hp = document.createElement('p');
          hp.className = 'q-hint';
          appendFormattedInline(hp, q.hint);
          card.appendChild(hp);
        }
      }

      if (q.type === 'multiple_select' && Array.isArray(q.answerOptions)) {
        const chosenSet = new Set(ans?.selected || []);
        const optsWrap = document.createElement('div');
        optsWrap.className = 'q-opts';
        q.answerOptions.forEach((opt, oIdx) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'q-opt-btn';
          if (chosenSet.has(oIdx)) {
            if (ans?.checked) b.classList.add(opt.isCorrect ? 'chosen-ok' : 'chosen-bad');
            else b.style.borderColor = '#38bdf8';
          }
          appendFormattedInline(b, `${chosenSet.has(oIdx) ? '☑ ' : '☐ '}${opt.text}`);
          b.addEventListener('click', () => {
            const next = new Set(chosenSet);
            if (next.has(oIdx)) next.delete(oIdx);
            else next.add(oIdx);
            this.quizAnswers.set(qIdx, { selected: [...next], checked: false, correct: false, rationale: '' });
            this.render();
          });
          optsWrap.appendChild(b);
        });
        const checkBtn = document.createElement('button');
        checkBtn.type = 'button';
        checkBtn.className = 'btn btn-primary btn-mini';
        checkBtn.textContent = 'Auswahl prüfen';
        checkBtn.addEventListener('click', () => {
          const expected = q.answerOptions.map((o, idx) => (o.isCorrect ? idx : -1)).filter((x) => x >= 0);
          const sel = [...chosenSet].sort((a, b) => a - b);
          const ok = sel.length === expected.length && sel.every((v, idx) => v === expected[idx]);
          const notes = q.answerOptions.filter((o) => o.isCorrect && o.rationale).map((o) => o.rationale).join(' ');
          this.quizAnswers.set(qIdx, {
            selected: sel,
            checked: true,
            correct: ok,
            rationale: (ok ? '✅ Alle richtigen Aussagen erkannt! ' : '❌ Prüfe deine Auswahl noch einmal: ') + notes,
          });
          this._saveTheoryProgress();
          this.render();
        });
        card.append(optsWrap, checkBtn);
      } else if (q.type === 'fill_in_the_blank') {
        const row = document.createElement('div');
        row.className = 'q-fill-row';
        const inp = document.createElement('input');
        inp.type = 'text';
        inp.className = 'q-fill-input';
        inp.placeholder = 'Antwort eingeben…';
        inp.value = this.quizDrafts.has(qIdx) ? this.quizDrafts.get(qIdx) : (ans?.text || '');
        inp.addEventListener('input', () => {
          this.quizDrafts.set(qIdx, inp.value);
        });
        const checkBtn = document.createElement('button');
        checkBtn.type = 'button';
        checkBtn.className = 'btn btn-primary btn-mini';
        checkBtn.textContent = 'Prüfen';
        const doCheck = () => {
          const val = inp.value.trim();
          this.quizDrafts.set(qIdx, val);
          const ok = q.acceptableAnswers.some((a) => a.toLowerCase() === val.toLowerCase());
          this.quizAnswers.set(qIdx, {
            text: val,
            correct: ok,
            rationale: (ok ? '✅ Richtig! ' : `❌ Erwartet: ${q.bestAnswer}. `) + (q.rationale || ''),
          });
          this._saveTheoryProgress();
          this.render();
        };
        checkBtn.addEventListener('click', doCheck);
        inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') doCheck(); });
        row.append(inp, checkBtn);
        card.appendChild(row);
      } else if (q.type === 'short_answer') {
        const btnBar = document.createElement('div');
        btnBar.className = 'q-fill-row';
        const revBtn = document.createElement('button');
        revBtn.type = 'button';
        revBtn.className = 'btn btn-mini';
        revBtn.textContent = ans?.revealed ? '👁️ Musterlösung sichtbar' : '👁️ Musterlösung anzeigen';
        revBtn.addEventListener('click', () => {
          this.quizAnswers.set(qIdx, {
            revealed: true,
            correct: Boolean(ans?.correct),
            rated: Boolean(ans?.rated),
            rationale: `Musterlösung: ${q.modelAnswer}${q.rationale ? ' — ' + q.rationale : ''}`,
          });
          this._saveTheoryProgress();
          this.render();
        });
        btnBar.appendChild(revBtn);

        if (ans?.revealed) {
          const okBtn = document.createElement('button');
          okBtn.type = 'button';
          okBtn.className = 'btn btn-mini ' + (ans.rated && ans.correct ? 'btn-primary' : '');
          okBtn.textContent = '✅ Hätte ich gewusst';
          okBtn.addEventListener('click', () => {
            this.quizAnswers.set(qIdx, { ...ans, rated: true, correct: true });
            this._saveTheoryProgress();
            this.render();
          });
          const retryBtn = document.createElement('button');
          retryBtn.type = 'button';
          retryBtn.className = 'btn btn-mini';
          retryBtn.textContent = '🔁 Noch üben';
          retryBtn.addEventListener('click', () => {
            this.quizAnswers.set(qIdx, { ...ans, rated: true, correct: false });
            this._saveTheoryProgress();
            this.render();
          });
          btnBar.append(okBtn, retryBtn);
        }
        card.appendChild(btnBar);
      } else if (Array.isArray(q.answerOptions)) {
        const optsWrap = document.createElement('div');
        optsWrap.className = 'q-opts';
        q.answerOptions.forEach((opt, oIdx) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'q-opt-btn';
          if (ans?.chosen === oIdx) b.classList.add(opt.isCorrect ? 'chosen-ok' : 'chosen-bad');
          appendFormattedInline(b, opt.text);
          b.addEventListener('click', () => {
            this.quizAnswers.set(qIdx, {
              chosen: oIdx,
              correct: Boolean(opt.isCorrect),
              rationale: (opt.isCorrect ? '✅ Richtig! ' : '❌ Nicht ganz: ') + (opt.rationale || ''),
            });
            this._saveTheoryProgress();
            this.render();
          });
          optsWrap.appendChild(b);
        });
        card.appendChild(optsWrap);
      }

      if (ans?.rationale) {
        const fb = document.createElement('div');
        const isUnratedShort = q.type === 'short_answer' && ans.revealed && !ans.rated;
        fb.className = 'q-feedback ' + (isUnratedShort ? 'info' : (ans.correct ? 'ok' : 'bad'));
        appendFormattedInline(fb, ans.rationale);
        card.appendChild(fb);
      }
      wrap.appendChild(card);
    });

    this.stageEl.appendChild(wrap);
  }

  renderPoster() {
    const pMeta = this.manifest.media.poster;
    if (pMeta.status === 'pending') {
      this.renderErrorNotice('⏳ Das Infoblatt-Poster wird noch vorbereitet – Mindmap, Lernkarten, Quiz & druckbarer Spickzettel stehen bereits bereit.');
      return;
    }
    if (pMeta.status !== 'included' || !pMeta.file) {
      this.renderErrorNotice('Infoblatt-Poster nicht verfügbar.');
      return;
    }
    const wrap = document.createElement('div');
    wrap.className = 'poster-wrap';
    const bar = document.createElement('div');
    bar.className = 'mm-toolbar';
    const btnZoom = document.createElement('button');
    btnZoom.type = 'button';
    btnZoom.className = 'btn btn-mini';
    btnZoom.textContent = this.posterZoom ? '🔍 An Fenster anpassen' : '🔎 Groß zoomen (100 %)';
    btnZoom.addEventListener('click', () => {
      this.posterZoom = !this.posterZoom;
      this.render();
    });
    const dl = document.createElement('a');
    dl.className = 'btn btn-mini-accent';
    dl.style.textDecoration = 'none';
    dl.href = this.mediaBase + pMeta.file;
    dl.download = pMeta.downloadName;
    dl.textContent = '⬇ Poster herunterladen (.png)';
    bar.append(btnZoom, dl);

    const img = document.createElement('img');
    img.className = 'poster-img' + (this.posterZoom ? ' zoomed' : '');
    img.src = this.mediaBase + pMeta.file;
    img.alt = pMeta.title || 'Spickzettel-Poster';
    wrap.append(bar, img);
    this.stageEl.appendChild(wrap);
  }

  renderSheet() {
    const sMeta = this.manifest.media.sheet;
    if (this.data.sheetError || !this.data.sheetMd) {
      this.renderErrorNotice(this.data.sheetError || 'Spickzettel nicht verfügbar.');
      return;
    }
    const bar = document.createElement('div');
    bar.className = 'mm-toolbar no-print';
    const btnPrint = document.createElement('button');
    btnPrint.type = 'button';
    btnPrint.className = 'btn btn-primary btn-mini';
    btnPrint.textContent = '🖨️ Infoblatt drucken / als PDF speichern';
    btnPrint.addEventListener('click', () => window.print());
    const dl = document.createElement('a');
    dl.className = 'btn btn-mini';
    dl.style.textDecoration = 'none';
    dl.href = this.mediaBase + sMeta.file;
    dl.download = sMeta.downloadName;
    dl.textContent = '⬇ Markdown herunterladen';
    bar.append(btnPrint, dl);

    this.stageEl.append(bar, renderMarkdownSafe(this.data.sheetMd));
  }
}

/**
 * Convenience helper to mount the top Praxis / Theorie & Medien switch bar
 * into any trainer with zero duplicated HTML.
 */
export function mountTheoryMode({
  manifestUrl = 'media/manifest.json',
  practiceSelector = 'main',
  insertAfterSelector = '#tour-bar',
  practiceLabel = '🖥️ Praxis (Sandbox)',
  tipText = 'Tipp: Erst Theorie schauen/hören, dann direkt in der Sandbox üben!',
  onModeChange = null,
} = {}) {
  const practiceEls = Array.from(document.querySelectorAll(practiceSelector));
  const anchorEl = document.querySelector(insertAfterSelector) || document.querySelector('.topbar');
  if (practiceEls.length === 0 || !anchorEl) return null;

  const nav = document.createElement('nav');
  nav.className = 'linux-mode-bar';
  nav.setAttribute('aria-label', 'Praxis oder Theorie');

  const tabs = document.createElement('div');
  tabs.className = 'linux-mode-tabs';

  const btnPractice = document.createElement('button');
  btnPractice.type = 'button';
  btnPractice.className = 'linux-mode-tab active';
  btnPractice.dataset.mainMode = 'practice';
  btnPractice.textContent = practiceLabel;

  const btnTheory = document.createElement('button');
  btnTheory.type = 'button';
  btnTheory.className = 'linux-mode-tab';
  btnTheory.dataset.mainMode = 'theory';
  btnTheory.textContent = '📚 Theorie & Übung (Spickzettel · Mindmap · Lernkarten · Quiz · Medien)';

  tabs.append(btnPractice, btnTheory);
  const pill = document.createElement('span');
  pill.className = 'pill';
  pill.textContent = tipText;
  nav.append(tabs, pill);

  const sec = document.createElement('section');
  sec.className = 'theory-workspace';
  sec.hidden = true;

  const subtabs = document.createElement('div');
  subtabs.className = 'theory-subtabs';
  for (const [id, label] of [
    ['media', '🎬 Video & 🎙️ Podcast'],
    ['mindmap', '🧠 Mindmap'],
    ['flashcards', '🃏 Lernkarten'],
    ['quiz', '❓ Quiz (10 Fragen)'],
    ['poster', '🖼️ Infoblatt-Poster'],
    ['sheet', '📄 Spickzettel'],
  ]) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'theory-subtab' + (id === 'media' ? ' active' : '');
    b.dataset.sub = id;
    b.textContent = label;
    subtabs.appendChild(b);
  }
  const stage = document.createElement('div');
  stage.className = 'theory-stage';
  sec.append(subtabs, stage);

  anchorEl.insertAdjacentElement('afterend', nav);
  nav.insertAdjacentElement('afterend', sec);

  const view = new TheoryView({ subtabsEl: subtabs, stageEl: stage, manifestUrl });

  const setMode = (mode) => {
    const isTheory = mode === 'theory';
    sec.hidden = !isTheory;
    for (const el of practiceEls) el.hidden = isTheory;
    btnPractice.classList.toggle('active', !isTheory);
    btnTheory.classList.toggle('active', isTheory);
    if (isTheory) view.ensureLoaded();
    if (typeof onModeChange === 'function') onModeChange(mode);
  };

  nav.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-main-mode]');
    if (b) setMode(b.dataset.mainMode);
  });

  return { view, setMode, navEl: nav, theoryEl: sec };
}
