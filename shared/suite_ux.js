/**
 * Shared Suite UX, Accessibility & Motivation Module for Informatik Lern-Suite.
 * - Global Beamer/A+ mode & Light/Dark high-contrast theme (persisted in localStorage)
 * - Accessible celebratory Toast notifications & Trainer Mastery Banner
 * - Conscious click-only Clipboard copy helper (never reads clipboard, never copies secrets)
 * - Keyboard UX helpers (Enter / Ctrl+Enter / Terminal ArrowUp-ArrowDown history)
 * Pure DOM textContent rendering (zero innerHTML).
 */

import { SUITE_TRAINERS } from './quest_tracker.js';

export const UI_PREFS_KEY = 'informatik_lern_suite_ui_v1';

const celebratedMastery = new Set();

export function readUiPrefs() {
  try {
    const raw = window.localStorage.getItem(UI_PREFS_KEY);
    if (!raw) return { theme: 'dark', beamer: false };
    const parsed = JSON.parse(raw);
    return {
      theme: parsed?.theme === 'light' ? 'light' : 'dark',
      beamer: Boolean(parsed?.beamer),
    };
  } catch {
    return { theme: 'dark', beamer: false };
  }
}

export function writeUiPrefs(prefs) {
  try {
    const clean = {
      theme: prefs?.theme === 'light' ? 'light' : 'dark',
      beamer: Boolean(prefs?.beamer),
    };
    window.localStorage.setItem(UI_PREFS_KEY, JSON.stringify(clean));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function applyUiPrefs(prefs = readUiPrefs()) {
  if (typeof document === 'undefined' || !document.body) return prefs;
  document.body.classList.toggle('ls-light', prefs.theme === 'light');
  document.body.classList.toggle('ls-beamer', Boolean(prefs.beamer));
  document.body.classList.toggle('is-beamer', Boolean(prefs.beamer));
  document.documentElement.classList.toggle('beamer-mode', Boolean(prefs.beamer));

  const btnTheme = document.getElementById('btn-suite-theme');
  if (btnTheme) {
    btnTheme.textContent = prefs.theme === 'light' ? '🌙 Dunkel' : '☀️ Hell';
    btnTheme.setAttribute('aria-pressed', String(prefs.theme === 'light'));
  }
  const btnBeamer = document.getElementById('btn-suite-beamer') || document.getElementById('btn-beamer');
  if (btnBeamer) {
    btnBeamer.textContent = prefs.beamer ? '📽️ Beamer: An' : '📽️ Beamer';
    btnBeamer.setAttribute('aria-pressed', String(Boolean(prefs.beamer)));
    btnBeamer.classList.toggle('btn-primary', Boolean(prefs.beamer));
  }
  return prefs;
}

/**
 * Mounts global Beamer (A+) and Light/Dark theme toggles once into a topbar container.
 */
export function mountGlobalControls(topbarActionsEl) {
  if (typeof document === 'undefined') return;
  const prefs = applyUiPrefs();
  if (!topbarActionsEl) return;

  // Sync with existing #btn-beamer (e.g., in permissions trainer) instead of duplicating
  const existingBeamer = document.getElementById('btn-beamer');
  if (!existingBeamer && !document.getElementById('btn-suite-beamer')) {
    const btnB = document.createElement('button');
    btnB.type = 'button';
    btnB.id = 'btn-suite-beamer';
    btnB.className = 'btn';
    btnB.title = 'Beamer- & Lesemodus (größere Schrift für Unterricht & Laptops)';
    btnB.addEventListener('click', () => {
      const cur = readUiPrefs();
      const next = { ...cur, beamer: !cur.beamer };
      writeUiPrefs(next);
      applyUiPrefs(next);
      showSuiteToast(next.beamer ? '📽️ Beamer-Modus (größere Schrift) aktiviert' : '📽️ Standard-Schriftgröße aktiv', 'info');
    });
    topbarActionsEl.appendChild(btnB);
  } else if (existingBeamer && !existingBeamer.dataset.lsSynced) {
    existingBeamer.dataset.lsSynced = '1';
    existingBeamer.addEventListener('click', () => {
      setTimeout(() => {
        const cur = readUiPrefs();
        const isNow = document.documentElement.classList.contains('beamer-mode') || document.body.classList.contains('is-beamer');
        writeUiPrefs({ ...cur, beamer: isNow });
        applyUiPrefs({ ...cur, beamer: isNow });
      }, 0);
    });
  }

  if (!document.getElementById('btn-suite-theme')) {
    const btnT = document.createElement('button');
    btnT.type = 'button';
    btnT.id = 'btn-suite-theme';
    btnT.className = 'btn';
    btnT.title = 'Zwischen hellem (Tageslicht/Beamer) und dunklem Design umschalten';
    btnT.addEventListener('click', () => {
      const cur = readUiPrefs();
      const next = { ...cur, theme: cur.theme === 'light' ? 'dark' : 'light' };
      writeUiPrefs(next);
      applyUiPrefs(next);
    });
    topbarActionsEl.appendChild(btnT);
  }

  applyUiPrefs(prefs);

  if (!window.__lsUiStorageBound) {
    window.__lsUiStorageBound = true;
    window.addEventListener('storage', (ev) => {
      if (ev.key === UI_PREFS_KEY) applyUiPrefs();
    });
  }
}

function getToastStack() {
  let stack = document.getElementById('ls-toast-stack');
  if (!stack) {
    stack = document.createElement('div');
    stack.id = 'ls-toast-stack';
    stack.className = 'ls-toast-stack';
    stack.setAttribute('aria-live', 'polite');
    stack.setAttribute('role', 'status');
    document.body.appendChild(stack);
  }
  return stack;
}

/**
 * Displays a concise non-blocking slide-in toast message (respects reduced motion).
 */
export function showSuiteToast(message, kind = 'ok', { actionLabel = null, actionHref = null, durationMs = 3800 } = {}) {
  if (typeof document === 'undefined' || !message) return;
  const stack = getToastStack();
  const toast = document.createElement('div');
  toast.className = `ls-toast is-${kind}`;

  const msgSpan = document.createElement('span');
  msgSpan.textContent = message;
  toast.appendChild(msgSpan);

  if (actionLabel && actionHref) {
    const a = document.createElement('a');
    a.className = 'ls-toast-link';
    a.href = actionHref;
    a.textContent = actionLabel;
    toast.appendChild(a);
  }

  stack.appendChild(toast);
  // Keep stack compact (max 3 visible toasts)
  while (stack.children.length > 3) {
    stack.firstElementChild.remove();
  }

  const timer = setTimeout(() => {
    toast.classList.add('is-leaving');
    setTimeout(() => toast.remove(), 220);
  }, durationMs);

  toast.addEventListener('click', (ev) => {
    if (ev.target.tagName !== 'A') {
      clearTimeout(timer);
      toast.remove();
    }
  });
}

/**
 * Celebrates a newly solved quest and shows a mastery toast + next-trainer bridge at 100 %.
 */
export function celebrateQuestSolved(trainerId, questTitle, doneCount, totalCount) {
  showSuiteToast(`🎉 Quest gelöst (${doneCount}/${totalCount}): ${questTitle}`, 'ok');

  if (totalCount > 0 && doneCount >= totalCount && !celebratedMastery.has(trainerId)) {
    celebratedMastery.add(trainerId);
    const curTrainer = SUITE_TRAINERS.find((t) => t.id === trainerId);
    const nextTrainer = curTrainer?.nextId ? SUITE_TRAINERS.find((t) => t.id === curTrainer.nextId) : null;
    setTimeout(() => {
      showSuiteToast(
        `🏆 Stark! Du hast alle ${totalCount} Quests in „${curTrainer?.title || trainerId}“ gemeistert!`,
        'celebrate',
        nextTrainer
          ? { actionLabel: `Weiter zu ${nextTrainer.title} →`, actionHref: `../../${nextTrainer.href}`, durationMs: 7500 }
          : { actionLabel: '🏠 Zurück zum Hub', actionHref: '../../index.html', durationMs: 6500 }
      );
    }, 650);
  }
}

/**
 * Safe click-only clipboard copy with visible status toast. Never reads clipboard.
 */
export async function copyTextSafely(text, label = 'Text') {
  const str = String(text ?? '');
  if (!str) {
    showSuiteToast(`Kein ${label} zum Kopieren vorhanden.`, 'warn');
    return false;
  }
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(str);
      showSuiteToast(`📋 ${label} in die Zwischenablage kopiert!`, 'ok', { durationMs: 2600 });
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = str;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    if (ok) {
      showSuiteToast(`📋 ${label} kopiert!`, 'ok', { durationMs: 2600 });
      return true;
    }
  } catch {
    // ignore
  }
  showSuiteToast(`Kopieren wurde vom Browser blockiert – bitte Text manuell markieren (Strg+C).`, 'warn');
  return false;
}

export function onEnter(inputEl, handler) {
  if (!inputEl || typeof handler !== 'function') return;
  inputEl.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter' && !ev.shiftKey) {
      ev.preventDefault();
      handler(ev);
    }
  });
}

export function onCtrlEnter(textareaEl, handler) {
  if (!textareaEl || typeof handler !== 'function') return;
  textareaEl.addEventListener('keydown', (ev) => {
    if ((ev.ctrlKey || ev.metaKey) && ev.key === 'Enter') {
      ev.preventDefault();
      handler(ev);
    }
  });
}

/**
 * Attaches ArrowUp / ArrowDown command history to a CLI input inside a form.
 */
export function attachTerminalHistory(inputEl, formEl) {
  if (!inputEl || !formEl) return;
  const history = [];
  let idx = -1;
  formEl.addEventListener('submit', () => {
    const val = inputEl.value.trim();
    if (val && history[history.length - 1] !== val) {
      history.push(val);
      if (history.length > 50) history.shift();
    }
    idx = history.length;
  }, true);

  inputEl.addEventListener('keydown', (ev) => {
    if (history.length === 0) return;
    if (ev.key === 'ArrowUp') {
      ev.preventDefault();
      idx = Math.max(0, idx - 1);
      inputEl.value = history[idx] || '';
    } else if (ev.key === 'ArrowDown') {
      ev.preventDefault();
      idx = Math.min(history.length, idx + 1);
      inputEl.value = idx < history.length ? history[idx] : '';
    }
  });
}
