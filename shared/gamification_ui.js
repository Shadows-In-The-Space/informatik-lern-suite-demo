/**
 * Shared Gamification UI, Web Audio Sound Effects, CSS Confetti,
 * Mission Board Modal & Offline PNG/Print Certificate.
 * Strictly Zero-innerHTML & 100 % Offline.
 */

import { showSuiteToast } from './suite_ux.js';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function formatStarsText(stars, max = 3) {
  const n = Math.max(0, Math.min(max, Number(stars) || 0));
  return '★'.repeat(n) + '☆'.repeat(max - n);
}

let sharedAudioCtx = null;
function getAudioCtx() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

/**
 * Synthesizes gentle Web Audio chimes when soundEnabled === true (default: false).
 */
export function playGamificationSound(kind = 'solve', enabled = false) {
  if (!enabled) return;
  try {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const sequences = {
      solve: [523.25, 659.25],
      badge: [587.33, 783.99, 987.77],
      rankUp: [523.25, 659.25, 783.99, 1046.5],
      mastery: [523.25, 659.25, 783.99, 1046.5, 1318.51],
    };
    const notes = sequences[kind] || sequences.solve;
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.08, now + idx * 0.08 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.08 + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.26);
    });
  } catch {
    // Ignore audio context errors in restricted environments
  }
}

/**
 * Lightweight CSS confetti burst (respects prefers-reduced-motion).
 */
export function triggerConfettiBurst({ intensity = 'normal' } = {}) {
  if (typeof document === 'undefined' || !document.body) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return;
  }
  const layer = el('div', 'gam-confetti-layer');
  layer.setAttribute('aria-hidden', 'true');
  const colors = ['#38bdf8', '#4ade80', '#fbbf24', '#f472b6', '#a78bfa', '#34d399'];
  const count = intensity === 'high' ? 36 : 20;

  for (let i = 0; i < count; i += 1) {
    const piece = el('span', 'gam-confetti-piece');
    const leftPct = 8 + Math.random() * 84;
    const dx = (Math.random() - 0.5) * 220;
    const rot = Math.round((Math.random() - 0.5) * 540);
    const delay = Math.round(Math.random() * 180);
    piece.style.left = `${leftPct.toFixed(1)}%`;
    piece.style.backgroundColor = colors[i % colors.length];
    piece.style.setProperty('--dx', `${dx.toFixed(0)}px`);
    piece.style.setProperty('--rot', `${rot}deg`);
    piece.style.animationDelay = `${delay}ms`;
    layer.appendChild(piece);
  }

  document.body.appendChild(layer);
  setTimeout(() => {
    layer.remove();
  }, 1500);
}

/**
 * Celebrates quest solve, star improvement, rank up, or new badges.
 */
export function celebrateGamificationResult({ result, quest, soundEnabled = false } = {}) {
  if (!result) return;
  const starsText = formatStarsText(result.attemptStars);
  const ticketLabel = quest?.ticketId ? `${quest.ticketId} ` : '';
  const title = quest?.title || result.questId;

  if (result.isFirstSolve) {
    const xpPart = result.gainedXp > 0 ? ` · +${result.gainedXp} XP` : '';
    showSuiteToast(
      `🎉 ${ticketLabel}gelöst (${starsText}${xpPart}): ${title}`,
      'ok',
      { durationMs: 4200 },
    );
  } else if (result.starsImproved) {
    const xpPart = result.gainedXp > 0 ? ` (+${result.gainedXp} XP)` : '';
    showSuiteToast(
      `🌟 Stern-Upgrade auf ${starsText}${xpPart} bei ${ticketLabel}${title}!`,
      'celebrate',
      { durationMs: 4200 },
    );
  }

  if (result.isFirstSolve || result.starsImproved) {
    const isMastery = result.summary.isComplete && result.isFirstSolve;
    triggerConfettiBurst({ intensity: isMastery || result.rankUp ? 'high' : 'normal' });
    if (isMastery) {
      playGamificationSound('mastery', soundEnabled);
    } else if (result.rankUp) {
      playGamificationSound('rankUp', soundEnabled);
    } else if (result.newBadges.length > 0) {
      playGamificationSound('badge', soundEnabled);
    } else {
      playGamificationSound('solve', soundEnabled);
    }
  }

  if (result.rankUp) {
    setTimeout(() => {
      showSuiteToast(
        `⬆️ Rang-Aufstieg! Du bist jetzt ${result.newRank.icon} ${result.newRank.title}!`,
        'celebrate',
        { durationMs: 5200 },
      );
    }, 350);
  }

  result.newBadges.forEach((b, idx) => {
    setTimeout(() => {
      showSuiteToast(`🏅 Neues Badge freigeschaltet: ${b.icon} ${b.title} – ${b.desc}`, 'info', { durationMs: 5000 });
    }, 650 + idx * 350);
  });
}

/**
 * Mounts compact Admin HUD button in the topbar.
 */
export function mountAdminHud({ containerEl, trainerId, gamification, onOpenBoard }) {
  if (!containerEl) return { update: () => {} };

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'gam-hud-btn';
  btn.title = 'Missions-Board, Ränge, Badges & Go-Live-Zertifikat öffnen';
  btn.addEventListener('click', () => onOpenBoard?.('missions'));
  containerEl.replaceChildren(btn);

  function update() {
    const summary = gamification.getSummary(trainerId);
    btn.replaceChildren();

    const statusPill = el('span', `gam-status-pill is-${summary.serverStatus.color}`, `${summary.serverStatus.icon} ${summary.serverStatus.label}`);
    const rankEl = el('span', 'gam-hud-rank', `${summary.rank.icon} ${summary.rank.title}`);
    const xpEl = el('span', 'gam-hud-stat', `${summary.totalXp} XP`);
    const starsEl = el('span', 'gam-hud-stat gam-hud-stars', `★ ${summary.totalStars}/${summary.maxStars}`);
    const progressEl = el('span', 'gam-hud-stat', `${summary.solvedCount}/${summary.totalQuests}`);

    btn.append(statusPill, rankEl, xpEl, starsEl, progressEl);

    if (summary.currentStreak >= 2) {
      btn.appendChild(el('span', 'gam-hud-streak', `🔥 ${summary.currentStreak}`));
    }

    if (summary.isComplete) {
      btn.classList.add('is-complete');
      btn.appendChild(el('span', 'gam-hud-cert-hint', '🏆 Zertifikat'));
    } else {
      btn.classList.remove('is-complete');
    }
  }

  update();
  return { update };
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function downloadCertificatePng(summary, learnerName, trainerId) {
  if (typeof document === 'undefined') return false;
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 800;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;

  // Background gradient
  const bg = ctx.createLinearGradient(0, 0, 1200, 800);
  bg.addColorStop(0, '#0f172a');
  bg.addColorStop(1, '#1e293b');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1200, 800);

  // Outer & inner decorative borders
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 4;
  drawRoundedRect(ctx, 28, 28, 1144, 744, 20);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, 44, 44, 1112, 712, 14);
  ctx.stroke();

  // Header badge
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('INFORMATIK LERN-SUITE · OFFLINE-ABSCHLUSSZERTIFIKAT', 80, 108);

  // Main certificate title
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 46px system-ui, sans-serif';
  ctx.fillText(summary.certificateTitle, 80, 174);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '24px system-ui, sans-serif';
  ctx.fillText(summary.title, 80, 216);

  // Learner name box
  ctx.fillStyle = 'rgba(56, 189, 248, 0.1)';
  drawRoundedRect(ctx, 80, 255, 1040, 110, 12);
  ctx.fill();

  ctx.fillStyle = '#94a3b8';
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText('AUSGESTELLT FÜR', 108, 292);

  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 38px system-ui, sans-serif';
  ctx.fillText(learnerName || 'Teilnehmer/in', 108, 342);

  // Metrics boxes
  const dateStr = new Date().toLocaleDateString('de-DE', { year: 'numeric', month: '2-digit', day: '2-digit' });
  const metrics = [
    { label: 'ADMIN-RANG', val: `${summary.rank.icon} ${summary.rank.title}` },
    { label: 'STERNE-WERTUNG', val: `${summary.totalStars} / ${summary.maxStars} ★` },
    { label: 'GESAMT-XP & STREAK', val: `${summary.totalXp} XP · 🔥 ${summary.bestStreak}` },
    { label: 'SERVER-STATUS', val: `${summary.serverStatus.icon} ${summary.serverStatus.label} (${dateStr})` },
  ];
  metrics.forEach((m, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const bx = 80 + col * 532;
    const by = 395 + row * 96;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.5;
    drawRoundedRect(ctx, bx, by, 508, 78, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(m.label, bx + 20, by + 28);
    ctx.fillStyle = '#f1f5f9';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText(m.val, bx + 20, by + 60);
  });

  // Badges section
  ctx.fillStyle = '#cbd5e1';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText(`FREIGESCHALTETE SKILL-BADGES (${summary.unlockedBadges.length}/${summary.allBadges.length})`, 80, 622);

  const badgeText = summary.unlockedBadges.length > 0
    ? summary.unlockedBadges.map((b) => `${b.icon} ${b.title}`).join('   ·   ')
    : 'Keine Badges freigeschaltet';
  ctx.fillStyle = '#7dd3fc';
  ctx.font = '20px system-ui, sans-serif';
  const words = badgeText.split('   ·   ');
  let line1 = '';
  let line2 = '';
  for (const w of words) {
    const next = line1 ? `${line1}  ·  ${w}` : w;
    if (next.length <= 76 && !line2) line1 = next;
    else line2 = line2 ? `${line2}  ·  ${w}` : w;
  }
  ctx.fillText(line1, 80, 658);
  if (line2) ctx.fillText(line2, 80, 690);

  // Footer
  ctx.fillStyle = '#64748b';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('100 % lokal im Browser generiert · Informatik Lern-Suite · Keine Datenübertragung', 80, 738);

  const url = canvas.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = url;
  a.download = `zertifikat-${trainerId}-${new Date().toISOString().slice(0, 10)}.png`;
  a.click();
  return true;
}

/**
 * Creates the Mission Board, Badges & Go-Live Certificate modal dialog.
 */
export function createMissionBoardModal({
  trainerId,
  quests,
  getQuestKey = (q) => String(q.id),
  gamification,
  onSelectQuest,
  onReplayQuest,
  onResetProgress,
}) {
  if (typeof document === 'undefined') {
    return { open: () => {}, close: () => {}, refresh: () => {} };
  }

  let printRoot = document.getElementById('gam-cert-print-root');
  if (!printRoot) {
    printRoot = el('div', 'gam-cert-print-root');
    printRoot.id = 'gam-cert-print-root';
    printRoot.setAttribute('aria-hidden', 'true');
    document.body.appendChild(printRoot);
  }

  const dialog = el('dialog', 'modal gam-modal');
  dialog.setAttribute('aria-labelledby', `gam-modal-title-${trainerId}`);
  const box = el('div', 'modal-box gam-modal-box');
  dialog.appendChild(box);
  document.body.appendChild(dialog);

  let activeTab = 'missions';
  let resetArmed = false;
  let resetTimer = null;

  dialog.addEventListener('click', (ev) => {
    if (ev.target === dialog) dialog.close();
  });

  function buildCertificateSheet(summary, learnerName) {
    const sheet = el('article', 'gam-cert-sheet');
    const head = el('div', 'gam-cert-head');
    const titleWrap = el('div');
    titleWrap.appendChild(el('div', 'gam-cert-kicker', 'INFORMATIK LERN-SUITE · GO-LIVE ABSCHLUSSZERTIFIKAT'));
    titleWrap.appendChild(el('h3', 'gam-cert-title', summary.certificateTitle));
    titleWrap.appendChild(el('p', 'gam-cert-sub', summary.title));
    head.appendChild(titleWrap);
    head.appendChild(el('span', 'gam-cert-seal', `${summary.serverStatus.icon} ${summary.serverStatus.label}`));
    sheet.appendChild(head);

    const recipient = el('div', 'gam-cert-recipient');
    recipient.appendChild(el('span', 'gam-cert-label', 'Ausgestellt für'));
    recipient.appendChild(el('strong', 'gam-cert-name', learnerName || 'Teilnehmer/in'));
    sheet.appendChild(recipient);

    const dateStr = new Date().toLocaleDateString('de-DE', { year: 'numeric', month: '2-digit', day: '2-digit' });
    const stats = el('div', 'gam-cert-stats');
    const items = [
      ['Admin-Rang', `${summary.rank.icon} ${summary.rank.title}`],
      ['Sterne', `${summary.totalStars} / ${summary.maxStars} ★`],
      ['Gesamt-XP', `${summary.totalXp} XP`],
      ['Sauberkeits-Streak', `🔥 Bestwert ${summary.bestStreak} · Datum: ${dateStr}`],
    ];
    for (const [lbl, val] of items) {
      const card = el('div', 'gam-cert-stat');
      card.appendChild(el('span', 'gam-cert-label', lbl));
      card.appendChild(el('strong', '', val));
      stats.appendChild(card);
    }
    sheet.appendChild(stats);

    const badgesWrap = el('div', 'gam-cert-badges');
    badgesWrap.appendChild(
      el('div', 'gam-cert-label', `Freigeschaltete Skill-Badges (${summary.unlockedBadges.length}/${summary.allBadges.length})`),
    );
    const badgeRow = el('div', 'gam-cert-badge-list');
    for (const b of summary.unlockedBadges) {
      badgeRow.appendChild(el('span', 'gam-cert-badge-pill', `${b.icon} ${b.title}`));
    }
    if (summary.unlockedBadges.length === 0) {
      badgeRow.appendChild(el('span', 'muted', 'Noch keine Badges freigeschaltet.'));
    }
    badgesWrap.appendChild(badgeRow);
    sheet.appendChild(badgesWrap);

    sheet.appendChild(
      el('p', 'gam-cert-footnote', '100 % lokal im Browser generiert · Offline-Trainingsnachweis'),
    );
    return sheet;
  }

  function render() {
    const summary = gamification.getSummary(trainerId);
    const prefs = gamification.getPrefs();
    box.replaceChildren();

    // Header
    const head = el('div', 'gam-modal-head');
    const titleWrap = el('div');
    const h2 = el('h2', '', `🎖️ Missions-Board · ${summary.title}`);
    h2.id = `gam-modal-title-${trainerId}`;
    titleWrap.appendChild(h2);
    titleWrap.appendChild(el('p', 'gam-modal-sub', summary.subtitle));

    const headControls = el('div', 'gam-modal-head-actions');
    const soundBtn = el(
      'button',
      `btn btn-mini ${prefs.soundEnabled ? 'is-active' : ''}`,
      prefs.soundEnabled ? '🔊 Ton: An' : '🔇 Ton: Aus',
    );
    soundBtn.type = 'button';
    soundBtn.title = 'Optionale Web-Audio-Erfolgstöne ein- oder ausschalten';
    soundBtn.addEventListener('click', () => {
      const next = !gamification.getPrefs().soundEnabled;
      gamification.setSoundEnabled(next);
      if (next) playGamificationSound('solve', true);
      render();
    });

    const closeBtn = el('button', 'btn btn-mini', '✕ Schließen');
    closeBtn.type = 'button';
    closeBtn.addEventListener('click', () => dialog.close());

    headControls.append(soundBtn, closeBtn);
    head.append(titleWrap, headControls);
    box.appendChild(head);

    // Overview Hero Strip
    const hero = el('div', 'gam-hero-strip');
    const heroLeft = el('div', 'gam-hero-rank');
    heroLeft.appendChild(
      el('div', 'gam-hero-rank-title', `${summary.rank.icon} ${summary.rank.title} · ${summary.totalXp} XP`),
    );
    const rankSub = summary.nextRank
      ? `Noch ${summary.nextRank.minXp - summary.totalXp} XP bis ${summary.nextRank.icon} ${summary.nextRank.title}`
      : 'Höchster Admin-Rang erreicht!';
    heroLeft.appendChild(el('div', 'gam-hero-rank-sub', rankSub));
    const bar = el('div', 'gam-xp-bar');
    const fill = el('div', 'gam-xp-fill');
    fill.style.width = `${summary.rankPct}%`;
    bar.appendChild(fill);
    heroLeft.appendChild(bar);

    const heroRight = el('div', 'gam-hero-metrics');
    heroRight.appendChild(
      el('span', `gam-status-pill is-${summary.serverStatus.color}`, `Server: ${summary.serverStatus.icon} ${summary.serverStatus.label}`),
    );
    heroRight.appendChild(el('span', 'gam-metric-pill', `🎫 ${summary.solvedCount}/${summary.totalQuests} Tickets`));
    heroRight.appendChild(el('span', 'gam-metric-pill is-gold', `★ ${summary.totalStars}/${summary.maxStars}`));
    heroRight.appendChild(el('span', 'gam-metric-pill', `🔥 Streak ${summary.currentStreak} (Best: ${summary.bestStreak})`));

    hero.append(heroLeft, heroRight);
    box.appendChild(hero);

    // Tabs
    const tabs = el('div', 'gam-tabs');
    const tabDefs = [
      { id: 'missions', label: `🎫 Incident-Tickets (${summary.solvedCount}/${summary.totalQuests})` },
      { id: 'badges', label: `🏅 Skill-Badges (${summary.unlockedBadges.length}/${summary.allBadges.length})` },
      { id: 'certificate', label: summary.isComplete ? '🏆 Go-Live-Zertifikat (Bereit!)' : '🏆 Go-Live-Zertifikat' },
    ];
    for (const td of tabDefs) {
      const b = el('button', `gam-tab${activeTab === td.id ? ' is-active' : ''}`, td.label);
      b.type = 'button';
      b.addEventListener('click', () => {
        activeTab = td.id;
        render();
      });
      tabs.appendChild(b);
    }
    box.appendChild(tabs);

    // Body
    const body = el('div', 'gam-modal-body');

    if (activeTab === 'missions') {
      const legend = el(
        'p',
        'gam-star-legend',
        `Sterne-Regel: ★ Gelöst · ★★ Ohne Lösungstipp ODER ${summary.cleanCriterionLabel} · ★★★ Beides (Bestwert zählt bei Wiederholung).`,
      );
      body.appendChild(legend);

      const list = el('div', 'gam-ticket-list');
      let nextMarked = false;
      for (const q of quests) {
        const key = getQuestKey(q);
        const rec = summary.quests[key] || null;
        const isNext = !rec && !nextMarked;
        if (isNext) nextMarked = true;

        const row = el('div', `gam-ticket-row${rec ? ' is-solved' : ''}${isNext ? ' is-next' : ''}${q.isFinale ? ' is-finale' : ''}`);
        const info = el('div', 'gam-ticket-info');
        const top = el('div', 'gam-ticket-top');
        top.appendChild(el('span', 'gam-ticket-id', q.ticketId || `Q${q.id}`));
        if (q.urgency) top.appendChild(el('span', 'gam-urgency-tag', q.urgency));
        if (q.reporter) top.appendChild(el('span', 'gam-reporter-tag', `Von: ${q.reporter}`));
        if (isNext) top.appendChild(el('span', 'gam-next-tag', '▶ Nächstes Ticket'));
        info.appendChild(top);
        info.appendChild(el('div', 'gam-ticket-title', q.title));
        info.appendChild(el('div', 'gam-ticket-story', q.story || q.summary || q.goal));

        const right = el('div', 'gam-ticket-right');
        const starsEl = el('div', `gam-stars${rec ? ' is-earned' : ''}`, rec ? formatStarsText(rec.stars) : '☆☆☆');
        right.appendChild(starsEl);
        right.appendChild(el('div', 'gam-ticket-xp', rec ? `${rec.xp} XP` : `Basis ${q.baseXp || 80} XP`));

        const actBtn = el(
          'button',
          `btn btn-mini ${!rec ? 'btn-primary' : ''}`,
          !rec ? 'Starten →' : (rec.stars < 3 ? 'Für 3 ★ wiederholen' : 'Anzeigen'),
        );
        actBtn.type = 'button';
        actBtn.addEventListener('click', () => {
          dialog.close();
          if (rec && rec.stars < 3 && onReplayQuest) {
            onReplayQuest(q);
          } else {
            onSelectQuest?.(q);
          }
        });
        right.appendChild(actBtn);

        row.append(info, right);
        list.appendChild(row);
      }
      body.appendChild(list);
    } else if (activeTab === 'badges') {
      const grid = el('div', 'gam-badges-grid');
      for (const b of summary.allBadges) {
        const card = el('div', `gam-badge-card${b.unlocked ? ' is-unlocked' : ' is-locked'}`);
        card.appendChild(el('div', 'gam-badge-icon', b.icon));
        const txt = el('div');
        txt.appendChild(el('div', 'gam-badge-title', b.title));
        txt.appendChild(el('div', 'gam-badge-desc', b.desc));
        card.appendChild(txt);
        card.appendChild(el('span', 'gam-badge-state', b.unlocked ? '✅ Frei' : '🔒 Offen'));
        grid.appendChild(card);
      }
      body.appendChild(grid);
    } else if (activeTab === 'certificate') {
      if (!summary.isComplete) {
        const remaining = summary.totalQuests - summary.solvedCount;
        const lockBox = el('div', 'gam-cert-locked');
        lockBox.appendChild(el('h3', '', '🔒 Go-Live-Zertifikat noch gesperrt'));
        lockBox.appendChild(
          el('p', '', `Löse noch ${remaining} Incident-Ticket${remaining === 1 ? '' : 's'}, um dein personalisiertes Go-Live-Abschlusszertifikat freizuschalten!`),
        );
        const goBtn = el('button', 'btn btn-primary', 'Zurück zu den Incident-Tickets');
        goBtn.type = 'button';
        goBtn.addEventListener('click', () => {
          activeTab = 'missions';
          render();
        });
        lockBox.appendChild(goBtn);
        body.appendChild(lockBox);
      } else {
        const formRow = el('div', 'gam-cert-form');
        const lbl = el('label', '', 'Name auf dem Zertifikat:');
        lbl.setAttribute('for', `gam-learner-input-${trainerId}`);
        const nameInput = el('input', 'gam-cert-input');
        nameInput.id = `gam-learner-input-${trainerId}`;
        nameInput.type = 'text';
        nameInput.maxLength = 60;
        nameInput.placeholder = 'z. B. Alex Muster (optional)';
        nameInput.value = prefs.learnerName || '';

        const pngBtn = el('button', 'btn btn-primary btn-mini', '🖼️ Als PNG speichern');
        pngBtn.type = 'button';
        pngBtn.addEventListener('click', () => {
          const cleanName = nameInput.value.trim() || 'Teilnehmer/in';
          gamification.setLearnerName(nameInput.value);
          if (downloadCertificatePng(summary, cleanName, trainerId)) {
            showSuiteToast('🖼️ Go-Live-Zertifikat als PNG heruntergeladen!', 'ok');
          }
        });

        const printBtn = el('button', 'btn btn-mini', '🖨️ Drucken');
        printBtn.type = 'button';
        printBtn.addEventListener('click', () => {
          const cleanName = nameInput.value.trim() || 'Teilnehmer/in';
          gamification.setLearnerName(nameInput.value);
          printRoot.replaceChildren(buildCertificateSheet(summary, cleanName));
          document.body.classList.add('printing-gam-cert');
          const cleanup = () => {
            document.body.classList.remove('printing-gam-cert');
          };
          window.addEventListener('afterprint', cleanup, { once: true });
          window.print();
          setTimeout(cleanup, 1500);
        });

        formRow.append(lbl, nameInput, pngBtn, printBtn);
        body.appendChild(formRow);

        const previewWrap = el('div', 'gam-cert-preview-wrap');
        const renderPreview = () => {
          const cleanName = nameInput.value.trim() || 'Teilnehmer/in';
          previewWrap.replaceChildren(buildCertificateSheet(summary, cleanName));
        };
        nameInput.addEventListener('input', () => {
          gamification.setLearnerName(nameInput.value);
          renderPreview();
        });
        renderPreview();
        body.appendChild(previewWrap);
      }
    }

    box.appendChild(body);

    // Footer with 2-click safety progress reset
    const foot = el('div', 'gam-modal-foot');
    const resetBtn = el(
      'button',
      `btn btn-mini ${resetArmed ? 'btn-danger-armed' : 'btn-danger-ghost'}`,
      resetArmed ? '⚠️ Wirklich alle Sterne & Quests dieses Trainers löschen?' : '↺ Trainer-Fortschritt zurücksetzen',
    );
    resetBtn.type = 'button';
    resetBtn.addEventListener('click', () => {
      if (!resetArmed) {
        resetArmed = true;
        render();
        clearTimeout(resetTimer);
        resetTimer = setTimeout(() => {
          resetArmed = false;
          if (dialog.open) render();
        }, 4500);
        return;
      }
      clearTimeout(resetTimer);
      resetArmed = false;
      onResetProgress?.();
      showSuiteToast('Fortschritt, Sterne & Badges dieses Trainers zurückgesetzt.', 'warn');
      render();
    });
    foot.appendChild(resetBtn);
    foot.appendChild(el('span', 'muted gam-foot-note', 'Speicherung erfolgt 100 % lokal in deinem Browser (localStorage).'));
    box.appendChild(foot);
  }

  return {
    open(defaultTab = 'missions') {
      activeTab = defaultTab;
      resetArmed = false;
      render();
      if (!dialog.open) dialog.showModal();
    },
    close() {
      if (dialog.open) dialog.close();
    },
    refresh() {
      if (dialog.open) render();
    },
  };
}
