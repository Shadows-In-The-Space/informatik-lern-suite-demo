/**
 * Reusable Toggleable Guided Tour Engine with Spotlight Highlight & Live Demo Trigger.
 * Pure DOM textContent rendering (zero innerHTML).
 */

export class GuidedTour {
  constructor({
    storageKey,
    steps,
    onDemo,
    toggleBtn,
    barEl,
    stepPillEl,
    badgeEl,
    titleEl,
    textEl,
    whyEl,
    demoBtn,
    prevBtn,
    nextBtn,
    closeBtn,
  }) {
    this.storageKey = storageKey;
    this.steps = steps || [];
    this.onDemo = onDemo || (() => {});
    this.els = {
      toggleBtn,
      barEl,
      stepPillEl,
      badgeEl,
      titleEl,
      textEl,
      whyEl,
      demoBtn,
      prevBtn,
      nextBtn,
      closeBtn,
    };
    this.stepIdx = 0;
    this.enabled = this._loadEnabled();
    this.demoRunning = false;
    this._bind();
  }

  isDemoRunning() {
    return this.demoRunning;
  }

  _loadEnabled() {
    try {
      const saved = localStorage.getItem(this.storageKey);
      return saved === null ? true : saved === '1';
    } catch {
      return true;
    }
  }

  setEnabled(flag) {
    this.enabled = Boolean(flag);
    try {
      localStorage.setItem(this.storageKey, this.enabled ? '1' : '0');
    } catch {
      // ignore
    }
    this.render();
  }

  _bind() {
    this.els.toggleBtn?.addEventListener('click', () => {
      if (!this.enabled && this.stepIdx >= this.steps.length - 1) this.stepIdx = 0;
      this.setEnabled(!this.enabled);
    });
    this.els.prevBtn?.addEventListener('click', () => {
      this.stepIdx = Math.max(0, this.stepIdx - 1);
      this.render();
    });
    this.els.nextBtn?.addEventListener('click', () => {
      if (this.stepIdx >= this.steps.length - 1) {
        this.setEnabled(false);
      } else {
        this.stepIdx++;
        this.render();
      }
    });
    this.els.closeBtn?.addEventListener('click', () => this.setEnabled(false));
    this.els.demoBtn?.addEventListener('click', () => {
      const step = this.steps[this.stepIdx];
      if (!step?.demoKey) return;
      this.demoRunning = true;
      try {
        this.onDemo(step.demoKey);
      } finally {
        this.demoRunning = false;
      }
    });

    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', (ev) => {
        if (!this.enabled) return;
        const tag = ev.target?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || ev.target?.isContentEditable) return;
        if (ev.key === 'Escape') {
          this.setEnabled(false);
        } else if (ev.key === 'ArrowRight' && ev.altKey) {
          ev.preventDefault();
          if (this.stepIdx < this.steps.length - 1) {
            this.stepIdx += 1;
            this.render();
          }
        } else if (ev.key === 'ArrowLeft' && ev.altKey) {
          ev.preventDefault();
          if (this.stepIdx > 0) {
            this.stepIdx -= 1;
            this.render();
          }
        }
      });
    }
  }

  clearSpotlight() {
    for (const el of document.querySelectorAll('.tour-spotlight')) {
      el.classList.remove('tour-spotlight');
    }
  }

  render() {
    this.clearSpotlight();
    if (this.els.toggleBtn) {
      this.els.toggleBtn.textContent = this.enabled ? '🎓 Tour: An' : '🎓 Tour: Aus';
      this.els.toggleBtn.classList.toggle('is-off', !this.enabled);
      this.els.toggleBtn.setAttribute('aria-pressed', String(this.enabled));
    }
    if (!this.els.barEl) return;
    this.els.barEl.hidden = !this.enabled;
    if (!this.enabled || this.steps.length === 0) return;

    const step = this.steps[this.stepIdx] || this.steps[0];
    const explanation = step.explanation || step.text || '';
    const why = step.whyItMatters || step.why || '';
    const selector = step.targetSelector || step.target || '';
    const demoLabel = step.demoLabel || (step.demoKey ? '▶ Live vorführen' : '');

    if (this.els.stepPillEl) this.els.stepPillEl.textContent = `Schritt ${this.stepIdx + 1} / ${this.steps.length}`;
    if (this.els.badgeEl) this.els.badgeEl.textContent = step.badge || '';
    if (this.els.titleEl) this.els.titleEl.textContent = step.title || '';
    if (this.els.textEl) this.els.textEl.textContent = explanation;
    if (this.els.whyEl) this.els.whyEl.textContent = why ? `💡 ${why}` : '';

    if (this.els.prevBtn) this.els.prevBtn.disabled = this.stepIdx === 0;
    if (this.els.nextBtn) {
      this.els.nextBtn.textContent =
        this.stepIdx === this.steps.length - 1 ? 'Tour abschließen ✓' : 'Weiter →';
    }
    if (this.els.demoBtn) {
      if (demoLabel && step.demoKey) {
        this.els.demoBtn.hidden = false;
        this.els.demoBtn.textContent = demoLabel;
      } else {
        this.els.demoBtn.hidden = true;
      }
    }

    if (selector) {
      const target = document.querySelector(selector);
      if (target) target.classList.add('tour-spotlight');
    }
  }
}
