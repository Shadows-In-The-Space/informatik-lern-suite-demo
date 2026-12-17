/**
 * Shared Resizable Layout & Panel-Maximize Manager for Informatik Lern-Suite.
 * - Drag-to-resize columns (vertical splitters) and stacked sections (horizontal splitters)
 * - Keyboard accessible (Arrow keys + Enter/Double-click reset)
 * - Persists custom sizes per trainer in localStorage
 * - One-click Panel Maximize (focus overlay) + Layout Reset button in topbar
 */

import { mountGlobalControls } from './suite_ux.js';

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function readStorage(key) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeStorage(key, obj) {
  try {
    window.localStorage.setItem(key, JSON.stringify(obj));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export class TrainerLayoutManager {
  constructor(trainerId) {
    this.trainerId = trainerId;
    this.storageKey = `lern_suite_layout_${trainerId}_v1`;
    this.state = readStorage(this.storageKey);
    this.resetCallbacks = [];
    this.activeBackdrop = null;
    this.activeMaximized = null;

    window.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape' && this.activeMaximized) {
        this.unmaximize();
      }
    });
  }

  save(id, value) {
    this.state[id] = value;
    writeStorage(this.storageKey, this.state);
  }

  clear(id) {
    delete this.state[id];
    writeStorage(this.storageKey, this.state);
  }

  resetAll() {
    this.state = {};
    try {
      window.localStorage.removeItem(this.storageKey);
    } catch {
      // ignore
    }
    this.unmaximize();
    for (const fn of this.resetCallbacks) fn();
  }

  /**
   * Injects a "📐 Layout ↺" button into the trainer's topbar actions.
   */
  attachResetButton(topbarActionsEl) {
    if (!topbarActionsEl) return null;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn';
    btn.id = 'btn-layout-reset';
    btn.textContent = '📐 Layout ↺';
    btn.title = 'Alle gezogenen Bereichsgrößen auf Standard zurücksetzen (oder Doppelklick auf einen Trennbalken)';
    btn.addEventListener('click', () => this.resetAll());

    const resetBtn = topbarActionsEl.querySelector('#btn-reset');
    if (resetBtn) topbarActionsEl.insertBefore(btn, resetBtn);
    else topbarActionsEl.appendChild(btn);
    mountGlobalControls(topbarActionsEl);
    return btn;
  }

  /**
   * Turns a 2- or 3-column container into a horizontally resizable flex split.
   * @param {HTMLElement} containerEl
   * @param {{ id: string, defaults?: number[], minPx?: number }} opts
   */
  splitColumns(containerEl, { id, defaults = null, minPx = 180 }) {
    if (!containerEl) return;
    const items = Array.from(containerEl.children).filter(
      (el) => el.nodeType === 1 && !el.classList.contains('ls-splitter')
    );
    if (items.length < 2) return;

    containerEl.classList.add('ls-split-row-container');
    for (const item of items) item.classList.add('ls-split-item');

    const defaultWeights =
      Array.isArray(defaults) && defaults.length === items.length
        ? defaults.slice()
        : items.map(() => 100 / items.length);

    const normalize = (arr) => {
      const sum = arr.reduce((a, b) => a + b, 0) || 1;
      return arr.map((v) => (v / sum) * 100);
    };

    let pcts =
      Array.isArray(this.state[id]) && this.state[id].length === items.length
        ? normalize(this.state[id])
        : normalize(defaultWeights);

    const applyPcts = () => {
      for (let i = 0; i < items.length; i++) {
        items[i].style.flex = `${pcts[i].toFixed(3)} 1 0%`;
      }
    };
    applyPcts();

    for (let i = 0; i < items.length - 1; i++) {
      const handle = document.createElement('div');
      handle.className = 'ls-splitter ls-splitter-col';
      handle.setAttribute('role', 'separator');
      handle.setAttribute('aria-orientation', 'vertical');
      handle.setAttribute('tabindex', '0');
      handle.title = 'Ziehen zum Anpassen der Breite · Doppelklick = Standard';
      containerEl.insertBefore(handle, items[i + 1]);

      const leftIdx = i;
      const rightIdx = i + 1;

      const adjustByPx = (dx, startPcts, totalWidth) => {
        const pairPct = startPcts[leftIdx] + startPcts[rightIdx];
        const minPct = Math.min(pairPct * 0.45, (minPx / Math.max(totalWidth, 1)) * 100);
        const deltaPct = (dx / Math.max(totalWidth, 1)) * 100;
        const newLeft = clamp(startPcts[leftIdx] + deltaPct, minPct, pairPct - minPct);
        pcts[leftIdx] = newLeft;
        pcts[rightIdx] = pairPct - newLeft;
        applyPcts();
      };

      handle.addEventListener('pointerdown', (ev) => {
        if (ev.button !== 0) return;
        ev.preventDefault();
        handle.setPointerCapture(ev.pointerId);
        handle.classList.add('is-dragging');
        document.body.classList.add('ls-resizing');

        const startX = ev.clientX;
        const startPcts = pcts.slice();
        const totalWidth = containerEl.getBoundingClientRect().width - (items.length - 1) * 12;

        const onMove = (mev) => {
          adjustByPx(mev.clientX - startX, startPcts, totalWidth);
        };
        const onUp = () => {
          handle.classList.remove('is-dragging');
          document.body.classList.remove('ls-resizing');
          handle.removeEventListener('pointermove', onMove);
          handle.removeEventListener('pointerup', onUp);
          handle.removeEventListener('pointercancel', onUp);
          this.save(id, pcts.slice());
        };
        handle.addEventListener('pointermove', onMove);
        handle.addEventListener('pointerup', onUp);
        handle.addEventListener('pointercancel', onUp);
      });

      handle.addEventListener('dblclick', () => {
        pcts = normalize(defaultWeights);
        this.clear(id);
        applyPcts();
      });

      handle.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter') {
          ev.preventDefault();
          pcts = normalize(defaultWeights);
          this.clear(id);
          applyPcts();
          return;
        }
        if (ev.key !== 'ArrowLeft' && ev.key !== 'ArrowRight') return;
        ev.preventDefault();
        const totalWidth = containerEl.getBoundingClientRect().width || 1000;
        adjustByPx(ev.key === 'ArrowLeft' ? -24 : 24, pcts.slice(), totalWidth);
        this.save(id, pcts.slice());
      });
    }

    this.resetCallbacks.push(() => {
      pcts = normalize(defaultWeights);
      applyPcts();
    });
  }

  /**
   * Inserts a horizontal drag splitter between two vertically stacked flex siblings.
   * Resizes `targetEl` (either `topEl` or `bottomEl`, whichever is fixed/sized).
   * @param {HTMLElement} topEl
   * @param {HTMLElement} bottomEl
   * @param {{ id: string, resizeTarget?: 'top'|'bottom', minTopPx?: number, minBottomPx?: number }} opts
   */
  splitRows(topEl, bottomEl, { id, resizeTarget = 'top', minTopPx = 90, minBottomPx = 90 }) {
    if (!topEl || !bottomEl || topEl.parentElement !== bottomEl.parentElement) return;
    const parent = topEl.parentElement;

    const handle = document.createElement('div');
    handle.className = 'ls-splitter ls-splitter-row';
    handle.setAttribute('role', 'separator');
    handle.setAttribute('aria-orientation', 'horizontal');
    handle.setAttribute('tabindex', '0');
    handle.title = 'Ziehen zum Anpassen der Höhe · Doppelklick = Standard';
    parent.insertBefore(handle, bottomEl);

    const sizedEl = resizeTarget === 'bottom' ? bottomEl : topEl;
    const origInline = {
      height: sizedEl.style.height,
      flex: sizedEl.style.flex,
      maxHeight: sizedEl.style.maxHeight,
      minHeight: sizedEl.style.minHeight,
    };

    const applyHeightPx = (px) => {
      sizedEl.style.height = `${Math.round(px)}px`;
      sizedEl.style.flex = `0 0 ${Math.round(px)}px`;
      sizedEl.style.maxHeight = 'none';
      sizedEl.style.minHeight = `${resizeTarget === 'bottom' ? minBottomPx : minTopPx}px`;
    };

    const resetStyle = () => {
      sizedEl.style.height = origInline.height;
      sizedEl.style.flex = origInline.flex;
      sizedEl.style.maxHeight = origInline.maxHeight;
      sizedEl.style.minHeight = origInline.minHeight;
    };

    if (typeof this.state[id] === 'number' && Number.isFinite(this.state[id])) {
      applyHeightPx(this.state[id]);
    }

    handle.addEventListener('pointerdown', (ev) => {
      if (ev.button !== 0) return;
      ev.preventDefault();
      handle.setPointerCapture(ev.pointerId);
      handle.classList.add('is-dragging');
      document.body.classList.add('ls-resizing');

      const startY = ev.clientY;
      const topH = topEl.getBoundingClientRect().height;
      const bottomH = bottomEl.getBoundingClientRect().height;
      const pairTotal = topH + bottomH;

      const onMove = (mev) => {
        const dy = mev.clientY - startY;
        if (resizeTarget === 'top') {
          const maxTop = Math.max(minTopPx, pairTotal - minBottomPx);
          applyHeightPx(clamp(topH + dy, minTopPx, maxTop));
        } else {
          const maxBottom = Math.max(minBottomPx, pairTotal - minTopPx);
          applyHeightPx(clamp(bottomH - dy, minBottomPx, maxBottom));
        }
      };

      const onUp = () => {
        handle.classList.remove('is-dragging');
        document.body.classList.remove('ls-resizing');
        handle.removeEventListener('pointermove', onMove);
        handle.removeEventListener('pointerup', onUp);
        handle.removeEventListener('pointercancel', onUp);
        this.save(id, Math.round(sizedEl.getBoundingClientRect().height));
      };

      handle.addEventListener('pointermove', onMove);
      handle.addEventListener('pointerup', onUp);
      handle.addEventListener('pointercancel', onUp);
    });

    handle.addEventListener('dblclick', () => {
      this.clear(id);
      resetStyle();
    });

    handle.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') {
        ev.preventDefault();
        this.clear(id);
        resetStyle();
        return;
      }
      if (ev.key !== 'ArrowUp' && ev.key !== 'ArrowDown') return;
      ev.preventDefault();
      const step = ev.key === 'ArrowUp' ? -24 : 24;
      const topH = topEl.getBoundingClientRect().height;
      const bottomH = bottomEl.getBoundingClientRect().height;
      const pairTotal = topH + bottomH;
      const next =
        resizeTarget === 'top'
          ? clamp(topH + step, minTopPx, Math.max(minTopPx, pairTotal - minBottomPx))
          : clamp(bottomH - step, minBottomPx, Math.max(minBottomPx, pairTotal - minTopPx));
      applyHeightPx(next);
      this.save(id, Math.round(next));
    });

    this.resetCallbacks.push(resetStyle);
  }

  /**
   * Adds a focus/maximize toggle button ("⤢") into `headerEl` to expand `panelEl` full-viewport.
   */
  attachMaximize(panelEl, headerEl) {
    if (!panelEl || !headerEl) return null;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ls-max-btn';
    btn.textContent = '⤢ Groß';
    btn.title = 'Bereich groß anzeigen (ESC zum Zurückkehren)';

    btn.addEventListener('click', () => {
      if (this.activeMaximized === panelEl) {
        this.unmaximize();
      } else {
        this.maximize(panelEl, btn);
      }
    });

    headerEl.appendChild(btn);
    return btn;
  }

  maximize(panelEl, btn) {
    this.unmaximize();
    const backdrop = document.createElement('div');
    backdrop.className = 'ls-max-backdrop';
    backdrop.addEventListener('click', () => this.unmaximize());
    document.body.appendChild(backdrop);

    panelEl.classList.add('ls-panel-maximized');
    btn.textContent = '✕ Normal';
    this.activeBackdrop = backdrop;
    this.activeMaximized = panelEl;
    this.activeMaxBtn = btn;
  }

  unmaximize() {
    if (this.activeMaximized) {
      this.activeMaximized.classList.remove('ls-panel-maximized');
    }
    if (this.activeMaxBtn) {
      this.activeMaxBtn.textContent = '⤢ Groß';
    }
    if (this.activeBackdrop) {
      this.activeBackdrop.remove();
    }
    this.activeMaximized = null;
    this.activeMaxBtn = null;
    this.activeBackdrop = null;
  }
}
