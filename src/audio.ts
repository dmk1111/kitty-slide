// Meows are real recordings (see public/sounds/CREDITS.md); every other sound
// is synthesised here so the app ships with almost no audio weight.

const MEOW_COUNT = 10;

export class Sound {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private meows: AudioBuffer[] = [];
  private bag: number[] = [];
  private last = -1;
  muted = localStorage.getItem('ks-muted') === '1';

  /** Must be called from a user gesture: browsers only start audio after a tap. */
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.9;
      this.master.connect(this.ctx.destination);
      void this.loadMeows();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  setMuted(m: boolean) {
    this.muted = m;
    localStorage.setItem('ks-muted', m ? '1' : '0');
    if (this.master) this.master.gain.value = m ? 0 : 0.9;
  }

  private async loadMeows() {
    const ctx = this.ctx!;
    const jobs = [];
    for (let i = 1; i <= MEOW_COUNT; i++) {
      const name = `sounds/meow${String(i).padStart(2, '0')}.mp3`;
      jobs.push(
        fetch(name)
          .then((r) => r.arrayBuffer())
          .then((b) => new Promise<AudioBuffer>((res, rej) => ctx.decodeAudioData(b, res, rej)))
          .then((buf) => this.meows.push(buf))
          .catch(() => undefined),
      );
    }
    await Promise.all(jobs);
  }

  /** Plays a random meow, never the same one twice in a row and cycling through all of them. */
  meow() {
    if (!this.ctx || !this.master || !this.meows.length) return;
    if (!this.bag.length) {
      this.bag = this.meows.map((_, i) => i).sort(() => Math.random() - 0.5);
      if (this.bag[this.bag.length - 1] === this.last && this.bag.length > 1) this.bag.reverse();
    }
    const i = this.bag.pop()!;
    this.last = i;
    const src = this.ctx.createBufferSource();
    src.buffer = this.meows[i];
    src.playbackRate.value = 0.95 + Math.random() * 0.12;
    const g = this.ctx.createGain();
    g.gain.value = 0.9;
    src.connect(g).connect(this.master);
    src.start();
  }

  private tone(freq: number, start: number, dur: number, type: OscillatorType, vol: number, slideTo?: number) {
    if (!this.ctx || !this.master) return;
    const t = this.ctx.currentTime + start;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  slide() {
    this.tone(320, 0, 0.12, 'sine', 0.08, 520);
  }
  bump() {
    this.tone(160, 0, 0.09, 'sine', 0.22, 90);
  }
  nope() {
    this.tone(220, 0, 0.1, 'square', 0.05);
    this.tone(170, 0.11, 0.12, 'square', 0.05);
  }
  plop() {
    this.tone(600, 0, 0.18, 'sine', 0.25, 140);
  }
  key() {
    [1318, 1568, 2093].forEach((f, i) => this.tone(f, i * 0.06, 0.25, 'triangle', 0.12));
  }
  unlock2() {
    this.tone(900, 0, 0.05, 'square', 0.06);
    this.tone(1400, 0.06, 0.3, 'triangle', 0.12);
  }
  tap() {
    this.tone(700, 0, 0.06, 'sine', 0.1);
  }
  win() {
    const notes = [523, 659, 784, 1047, 784, 1047, 1319];
    notes.forEach((f, i) => {
      this.tone(f, i * 0.11, 0.35, 'triangle', 0.16);
      this.tone(f * 2, i * 0.11, 0.2, 'sine', 0.04);
    });
  }
}
