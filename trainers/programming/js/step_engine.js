/**
 * Deterministic Time-Travel Step Timeline Engine for Programmier- & Algorithmen-Trainer.
 * Holds an immutable list of snapshots so students can step forward, step backward,
 * scrub, or auto-play at any speed without mutating history.
 */

export class StepTimeline {
  constructor(onChange = null) {
    this.steps = [];
    this.index = 0;
    this.timer = null;
    this.speedMs = 650;
    this.onChange = onChange;
  }

  load(steps, startAt = 0) {
    this.pause();
    this.steps = Array.isArray(steps) ? steps : [];
    this.index = Math.max(0, Math.min(startAt, Math.max(0, this.steps.length - 1)));
    this.emit();
  }

  current() {
    return this.steps[this.index] || null;
  }

  isPlaying() {
    return this.timer !== null;
  }

  canBack() {
    return this.index > 0;
  }

  canForward() {
    return this.index < this.steps.length - 1;
  }

  goTo(idx) {
    if (this.steps.length === 0) return null;
    this.index = Math.max(0, Math.min(idx, this.steps.length - 1));
    this.emit();
    return this.current();
  }

  reset() {
    this.pause();
    return this.goTo(0);
  }

  next() {
    if (!this.canForward()) {
      this.pause();
      return this.current();
    }
    this.index++;
    this.emit();
    if (!this.canForward()) this.pause();
    return this.current();
  }

  prev() {
    this.pause();
    if (!this.canBack()) return this.current();
    this.index--;
    this.emit();
    return this.current();
  }

  setSpeed(ms) {
    this.speedMs = Math.max(100, Math.min(2500, Number(ms) || 650));
    if (this.isPlaying()) {
      this.pause();
      this.play();
    }
  }

  play() {
    if (this.steps.length <= 1) return;
    if (!this.canForward()) this.index = 0;
    this.pause();
    this.timer = setInterval(() => {
      if (!this.canForward()) {
        this.pause();
        this.emit();
        return;
      }
      this.index++;
      this.emit();
      if (!this.canForward()) {
        this.pause();
        this.emit();
      }
    }, this.speedMs);
    this.emit();
  }

  pause() {
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
      this.emit();
    }
  }

  togglePlay() {
    if (this.isPlaying()) this.pause();
    else this.play();
  }

  emit() {
    if (typeof this.onChange === 'function') {
      this.onChange(this.current(), this.index, this.steps.length, this.isPlaying());
    }
  }
}
