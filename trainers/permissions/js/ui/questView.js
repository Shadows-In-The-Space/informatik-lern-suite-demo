import { QUESTS } from '../course/quests.js';
import { formatStarsText } from '../../../../shared/gamification_ui.js';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function questKey(id) {
  return `p${id}`;
}

/**
 * Pure display view for the 10 Course Quests / Incident Tickets.
 * Never mutates ProgressStore or localStorage on render (prevents Hub-Reset resurrection!).
 */
export function createQuestView({
  containerEl,
  onSelectQuest,
  onResetQuest,
  onRevealNudge,
  onRevealSolutionHint,
  onOpenMissionBoard,
}) {
  let showNudge = false;
  let showSolutionHint = false;
  let lastQuestId = null;

  function render(state, telemetry, completedSet = new Set(), opts = {}) {
    containerEl.replaceChildren();
    const gamSummary = opts.gamificationSummary || null;
    const attempt = opts.attemptState || {};

    if (state.questId !== lastQuestId) {
      lastQuestId = state.questId;
      showNudge = false;
      showSolutionHint = false;
    }

    const nav = el('div', 'quest-nav');
    const sandboxBtn = el('button', `quest-pill${state.questId === null ? ' is-active' : ''}`, 'Freies Labor');
    sandboxBtn.type = 'button';
    sandboxBtn.addEventListener('click', () => onSelectQuest(null));
    nav.appendChild(sandboxBtn);

    let nextTargetMarked = false;
    for (const q of QUESTS) {
      const k = questKey(q.id);
      const active = state.questId === q.id;
      const done = completedSet.has(k);
      const rec = gamSummary?.quests?.[k] || null;
      const isNextTarget = !done && !nextTargetMarked;
      if (isNextTarget) nextTargetMarked = true;

      let label = String(q.id);
      if (done) {
        label = rec ? `✓ ${q.id} ★${rec.stars}` : `✓ ${q.id}`;
      } else if (q.isFinale) {
        label = `🏁 ${q.id}`;
      }

      const cls = [
        'quest-pill',
        active ? 'is-active' : '',
        done ? 'is-solved' : '',
        isNextTarget ? 'is-next-target' : '',
        q.isFinale ? 'is-finale' : '',
      ].filter(Boolean).join(' ');

      const btn = el('button', cls, label);
      btn.type = 'button';
      btn.title = `${q.ticketId || `Quest ${q.id}`}: ${q.title} (${q.topic})`;
      btn.addEventListener('click', () => onSelectQuest(q.id));
      nav.appendChild(btn);
    }

    if (onOpenMissionBoard) {
      const boardBtn = el('button', 'quest-pill', '🎖️ Board');
      boardBtn.type = 'button';
      boardBtn.title = 'Missions-Board, Skill-Badges & Zertifikat öffnen';
      boardBtn.addEventListener('click', () => onOpenMissionBoard('missions'));
      nav.appendChild(boardBtn);
    }

    containerEl.appendChild(nav);

    if (state.questId === null) {
      const box = el('div', 'quest-body');
      box.appendChild(el('h3', 'quest-title', 'Freies Labor: Büro-Webserver für die Kurszeitung'));
      box.appendChild(el('p', 'quest-summary', 'Probiere alle Konten (anna, ben, gast, www-data, root) aus, klicke Zeichen in ls -l an, ändere Rechte per Matrix oder Terminal oder starte eines der 10 Incident-Tickets oben!'));
      const firstOpen = QUESTS.find((q) => !completedSet.has(questKey(q.id))) || QUESTS[0];
      const startBtn = el('button', 'btn btn-primary', `${firstOpen.ticketId || `Ticket ${firstOpen.id}`} starten: ${firstOpen.title} →`);
      startBtn.type = 'button';
      startBtn.addEventListener('click', () => onSelectQuest(firstOpen.id));
      box.appendChild(startBtn);
      containerEl.appendChild(box);
      return;
    }

    const quest = QUESTS.find((q) => q.id === state.questId);
    if (!quest) return;

    const evaluation = quest.evaluate(state, telemetry);
    const k = questKey(quest.id);
    const isPersistedDone = completedSet.has(k);
    const savedRec = gamSummary?.quests?.[k] || null;

    const box = el('div', 'quest-body');

    // Ticket metadata strip
    const meta = el('div', 'gam-ticket-meta');
    meta.appendChild(el('span', 'gam-ticket-id', quest.ticketId || `Ticket #${quest.id}`));
    if (quest.urgency) meta.appendChild(el('span', 'gam-urgency-tag', quest.urgency));
    if (quest.reporter) meta.appendChild(el('span', 'gam-reporter-tag', `Absender: ${quest.reporter}`));
    if (savedRec) {
      meta.appendChild(el('span', 'gam-stars is-earned', formatStarsText(savedRec.stars)));
    }
    box.appendChild(meta);

    const head = el('div', 'quest-head');
    head.appendChild(el('span', 'quest-topic', `Mission ${quest.id}/${QUESTS.length} · ${quest.topic}`));
    if (evaluation.passed || isPersistedDone) {
      head.appendChild(el('span', 'quest-done-badge', evaluation.passed ? '✅ Ticket gelöst!' : '✅ Bereits abgeschlossen'));
    }
    box.appendChild(head);

    box.appendChild(el('h3', 'quest-title', quest.title));
    box.appendChild(el('p', 'quest-summary', quest.story || quest.summary));
    box.appendChild(el('p', 'quest-goal', `Aufgabe: ${quest.goalText}`));

    // Live star criteria preview
    const hintLevel = Number(attempt.hintLevel) || 0;
    const hadWarn = Boolean(attempt.hadSecurityWarning);
    const usedTerm = Boolean(attempt.usedTerminal);

    const liveBar = el('div', 'gam-star-live');
    liveBar.appendChild(
      el(
        'span',
        `gam-crit-pill ${hintLevel >= 2 ? 'is-lost' : 'is-ok'}`,
        hintLevel >= 2 ? '✗ Lösungstipp genutzt (-1 ★)' : '✓ Ohne Lösungstipp',
      ),
    );
    liveBar.appendChild(
      el(
        'span',
        `gam-crit-pill ${hadWarn ? 'is-lost' : 'is-ok'}`,
        hadWarn ? '✗ Sicherheits-Warnung (-1 ★)' : '✓ Least Privilege sauber',
      ),
    );
    liveBar.appendChild(
      el(
        'span',
        `gam-crit-pill ${usedTerm ? 'is-ok' : ''}`,
        usedTerm ? '⚡ Terminal-Bonus +20 XP' : '💻 Terminal: +20 XP Bonus',
      ),
    );
    box.appendChild(liveBar);

    if (evaluation.warning) {
      box.appendChild(el('div', 'quest-warning', `⚠️ Least-Privilege-Warnung: ${evaluation.warning}`));
    }

    if (evaluation.passed && quest.debrief) {
      const attemptRes = attempt.lastAttemptResult;
      const starSummary = attemptRes
        ? ` (${formatStarsText(attemptRes.attemptStars)}${attemptRes.gainedXp > 0 ? ` · +${attemptRes.gainedXp} XP` : ''})`
        : '';
      box.appendChild(el('div', 'gam-debrief', `💬 ${quest.debrief}${starSummary}`));
    }

    const list = el('ul', 'quest-checks');
    for (const c of evaluation.checks) {
      list.appendChild(el('li', `quest-check ${c.pass ? 'is-pass' : 'is-todo'}`, `${c.pass ? '✅' : '⬜'} ${c.label}`));
    }
    box.appendChild(list);

    const actions = el('div', 'quest-actions');
    const nudgeBtn = el(
      'button',
      'btn btn-ghost',
      showNudge ? '💡 Denkanstoß ausblenden' : '💡 Denkanstoß (kostenlos)',
    );
    nudgeBtn.type = 'button';
    nudgeBtn.addEventListener('click', () => {
      showNudge = !showNudge;
      if (showNudge) onRevealNudge?.(quest.id);
      render(state, telemetry, completedSet, opts);
    });
    actions.appendChild(nudgeBtn);

    const hintBtn = el(
      'button',
      'btn btn-ghost',
      showSolutionHint ? '🔑 Lösungstipp ausblenden' : '🔑 Lösungstipp (-1 ★)',
    );
    hintBtn.type = 'button';
    hintBtn.addEventListener('click', () => {
      showSolutionHint = !showSolutionHint;
      if (showSolutionHint) onRevealSolutionHint?.(quest.id);
      render(state, telemetry, completedSet, opts);
    });
    actions.appendChild(hintBtn);

    const resetBtn = el('button', 'btn btn-ghost', '↺ Ticket neu starten');
    resetBtn.type = 'button';
    resetBtn.addEventListener('click', () => onResetQuest(quest.id));
    actions.appendChild(resetBtn);

    if ((evaluation.passed || isPersistedDone) && quest.id < QUESTS.length) {
      const nextBtn = el('button', 'btn btn-primary', `Nächstes Ticket (${quest.id + 1}) →`);
      nextBtn.type = 'button';
      nextBtn.addEventListener('click', () => onSelectQuest(quest.id + 1));
      actions.appendChild(nextBtn);
    } else if (gamSummary?.isComplete && onOpenMissionBoard) {
      const certBtn = el('button', 'btn btn-primary', '🏆 Go-Live-Zertifikat');
      certBtn.type = 'button';
      certBtn.addEventListener('click', () => onOpenMissionBoard('certificate'));
      actions.appendChild(certBtn);
    }
    box.appendChild(actions);

    if (showNudge && quest.nudge) {
      box.appendChild(el('div', 'gam-nudge-box', `💡 Denkanstoß: ${quest.nudge}`));
    }

    if (showSolutionHint) {
      box.appendChild(el('div', 'quest-hint', `🔑 Lösungstipp: ${quest.hint}`));
    }

    containerEl.appendChild(box);
  }

  return { render };
}
