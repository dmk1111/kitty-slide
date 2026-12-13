import {
  COLORS,
  DX,
  DY,
  goneCount,
  holeOpen,
  initialState,
  isAsleep,
  isWon,
  occupancy,
  parseLevel,
  solve,
  step,
  type Dir,
  type Level,
  type LevelSrc,
  type Move,
  type State,
} from './engine.ts';
import { accent, drawBoard, drawCat, drawHand, drawHole, drawKey, IDLE_KINDS, type PieceLook } from './render.ts';

const IDLE_MS = 1800;
import type { Sound } from './audio.ts';
import { shapeOf } from './shapes.ts';

interface Slide {
  i: number;
  fx: number;
  fy: number;
  tx: number;
  ty: number;
  t0: number;
  dur: number;
  fell: boolean;
  hole: number;
  keys: { k: number; frac: number; done: boolean }[];
  d: Dir;
}

interface Fall {
  i: number;
  x: number; // origin px at the moment it reached the hole
  y: number;
  hx: number; // hole centre px
  hy: number;
  t0: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  color: string;
  kind: number; // 0 heart, 1 confetti, 2 sparkle
  rot: number;
  vr: number;
  size: number;
}

export interface GameHooks {
  onWin(): void;
  onStuck(stuck: boolean): void;
  onMove(): void;
  /** Kitty Book pages met in play, such as cat:3, shape:L3 or trick:lock. */
  onDiscover(ids: string[]): void;
}

const ease = (t: number) => 1 - (1 - t) * (1 - t);

export class Game {
  private ctx: CanvasRenderingContext2D;
  private board = document.createElement('canvas');
  private L!: Level;
  private src!: LevelSrc;
  private s!: State;
  private history: State[] = [];
  private S = 60;
  private ox = 0;
  private oy = 0;
  private cw = 0;
  private ch = 0;
  private dpr = 1;
  private slide: Slide | null = null;
  private falls: Fall[] = [];
  private wiggle: { i: number; t0: number; d: number } | null = null;
  private lookDir: number[] = [];
  private lookUntil: number[] = [];
  private blinkAt: number[] = [];
  private idleAt: number[] = [];
  private idleKind: number[] = [];
  private particles: Particle[] = [];
  private holeVis: number[] = [];
  private keyVis: number[] = [];
  private hint: (Move & { t0: number }) | null = null;
  private guided = false;
  private won = false;
  private selected = -1;
  private pointer: { id: number; x: number; y: number; piece: number; done: boolean } | null = null;
  private running = false;
  private last = 0;
  private worker: Worker | null = null;
  private reqId = 0;
  private hintPending = false;

  private canvas: HTMLCanvasElement;
  private sound: Sound;
  private hooks: GameHooks;

  constructor(canvas: HTMLCanvasElement, sound: Sound, hooks: GameHooks) {
    this.canvas = canvas;
    this.sound = sound;
    this.hooks = hooks;
    this.ctx = canvas.getContext('2d')!;
    canvas.addEventListener('pointerdown', (e) => this.down(e));
    canvas.addEventListener('pointermove', (e) => this.move(e));
    canvas.addEventListener('pointerup', (e) => this.up(e));
    canvas.addEventListener('pointercancel', (e) => this.up(e));
    new ResizeObserver(() => this.resize()).observe(canvas.parentElement!);
    try {
      this.worker = new Worker(new URL('./hint-worker.ts', import.meta.url), { type: 'module' });
      this.worker.onmessage = (e) => this.onWorker(e.data);
    } catch {
      this.worker = null;
    }
  }

  load(src: LevelSrc, guided: boolean) {
    this.src = src;
    this.L = parseLevel(src);
    this.guided = guided;
    this.restart();
    this.resize();
    const tricks: string[] = [];
    if (this.L.stone.some((v) => v === 1)) tricks.push('trick:stone');
    if (this.L.pieces.some((p) => p.axis)) tricks.push('trick:axis');
    if (this.L.pieces.some((p) => p.sleep)) tricks.push('trick:sleep');
    if (this.L.pieces.some((p) => p.lock)) tricks.push('trick:lock');
    if (tricks.length) this.hooks.onDiscover(tricks);
  }

  restart() {
    this.s = initialState(this.L);
    this.history = [];
    this.resetVisuals();
    this.hooks.onStuck(false);
    this.afterSettle();
  }

  undo() {
    if (!this.history.length || this.won) return;
    this.s = this.history.pop()!;
    this.resetVisuals();
    this.hooks.onStuck(false);
    this.sound.tap();
    this.afterSettle();
  }

  canUndo() {
    return this.history.length > 0;
  }

  requestHint() {
    if (this.won || this.slide) return;
    if (!this.worker) {
      const r = solve(this.L, this.s, 60000);
      this.applyHint(r.status, r.moves[0] ?? null);
      return;
    }
    this.hintPending = true;
    this.worker.postMessage({ id: ++this.reqId, src: this.src, state: this.s, limit: 250000 });
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    requestAnimationFrame((t) => this.frame(t));
  }

  stop() {
    this.running = false;
  }

  private resetVisuals() {
    const n = this.L.pieces.length;
    this.slide = null;
    this.falls = [];
    this.wiggle = null;
    this.won = false;
    this.hint = null;
    this.particles.length = 0;
    const now = performance.now();
    this.lookDir = new Array(n).fill(-1);
    this.lookUntil = new Array(n).fill(0);
    this.blinkAt = Array.from({ length: n }, () => now + 1500 + Math.random() * 4000);
    this.idleAt = Array.from({ length: n }, () => now + 4000 + Math.random() * 12000);
    this.idleKind = Array.from({ length: n }, () => 1 + Math.floor(Math.random() * IDLE_KINDS));
    this.holeVis = Array.from({ length: COLORS.length }, (_, c) => (holeOpen(this.L, this.s, c) ? 1 : 0));
    this.keyVis = this.L.keys.map((_, k) => (this.s.keys & (1 << k) ? 0 : 1));
  }

  resize() {
    const parent = this.canvas.parentElement!;
    const r = parent.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.cw = r.width;
    this.ch = r.height;
    this.canvas.width = Math.round(r.width * this.dpr);
    this.canvas.height = Math.round(r.height * this.dpr);
    this.canvas.style.width = r.width + 'px';
    this.canvas.style.height = r.height + 'px';
    if (!this.L) return;
    const S = Math.floor(Math.min((r.width - 24) / (this.L.w + 0.5), (r.height - 24) / (this.L.h + 0.5), 140));
    this.S = Math.max(S, 20);
    this.ox = Math.round((r.width - this.L.w * this.S) / 2);
    this.oy = Math.round((r.height - this.L.h * this.S) / 2);
    const pad = Math.ceil(this.S * 0.4);
    this.board.width = Math.round((this.L.w * this.S + pad * 2) * this.dpr);
    this.board.height = Math.round((this.L.h * this.S + pad * 2) * this.dpr);
    const b = this.board.getContext('2d')!;
    b.setTransform(this.dpr, 0, 0, this.dpr, pad * this.dpr, pad * this.dpr);
    drawBoard(b, this.L, this.S);
  }

  // ---------- input ----------

  private toCell(e: PointerEvent) {
    const r = this.canvas.getBoundingClientRect();
    const x = e.clientX - r.left - this.ox;
    const y = e.clientY - r.top - this.oy;
    return { x: x / this.S, y: y / this.S };
  }

  private pieceAt(fx: number, fy: number): number {
    const occ = occupancy(this.L, this.s);
    const cx = Math.floor(fx);
    const cy = Math.floor(fy);
    if (cx >= 0 && cy >= 0 && cx < this.L.w && cy < this.L.h && occ[cy * this.L.w + cx] >= 0) return occ[cy * this.L.w + cx];
    // forgiving touch: the nearest cat within about half a cell
    let best = -1;
    let bestD = 0.75;
    for (let y = 0; y < this.L.h; y++)
      for (let x = 0; x < this.L.w; x++) {
        const o = occ[y * this.L.w + x];
        if (o < 0) continue;
        const d = Math.hypot(fx - (x + 0.5), fy - (y + 0.5)) - 0.5;
        if (d < bestD) {
          bestD = d;
          best = o;
        }
      }
    return best;
  }

  private down(e: PointerEvent) {
    this.sound.unlock();
    if (this.pointer || this.won) return;
    const c = this.toCell(e);
    const piece = this.pieceAt(c.x, c.y);
    // Only touches on a cat count, so a thumb resting on the screen edge never blocks play.
    if (piece < 0) return;
    this.pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, piece, done: false };
    this.selected = piece;
    this.canvas.setPointerCapture(e.pointerId);
  }

  private move(e: PointerEvent) {
    const p = this.pointer;
    if (!p || p.id !== e.pointerId || p.done || p.piece < 0) return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < Math.max(14, this.S * 0.25)) return;
    p.done = true;
    const d: Dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0;
    this.tryMove(p.piece, d);
  }

  private up(e: PointerEvent) {
    const p = this.pointer;
    if (!p || p.id !== e.pointerId) return;
    if (!p.done && p.piece >= 0 && !this.slide) {
      // a tap makes the cat look up and wiggle
      this.wiggle = { i: p.piece, t0: performance.now(), d: -1 };
      this.lookDir[p.piece] = 0;
      this.lookUntil[p.piece] = performance.now() + 900;
    }
    this.pointer = null;
    this.selected = -1;
  }

  private tryMove(i: number, d: Dir) {
    if (this.slide) this.finishSlide(true);
    const r = step(this.L, this.s, i, d);
    const now = performance.now();
    if (!r) {
      this.wiggle = { i, t0: now, d };
      this.sound.nope();
      return;
    }
    this.history.push(this.s);
    const from = this.s;
    this.s = r.s;
    this.hint = null;
    this.hooks.onStuck(false);
    this.hooks.onMove();
    this.lookDir[i] = d;
    this.lookUntil[i] = now + 1200;
    const p = this.L.pieces[i];
    const keys = r.keysGot.map((k) => {
      const kc = this.L.keys[k];
      const kx = kc % this.L.w;
      const ky = Math.floor(kc / this.L.w);
      let steps = r.dist;
      for (let c = 0; c < p.cells.length; c += 2) {
        const sx = from.x[i] + p.cells[c];
        const sy = from.y[i] + p.cells[c + 1];
        const n = DX[d] ? (kx - sx) * DX[d] : (ky - sy) * DY[d];
        const perp = DX[d] ? ky === sy : kx === sx;
        if (perp && n >= 1) steps = Math.min(steps, n);
      }
      return { k, frac: steps / r.dist, done: false };
    });
    this.slide = {
      i,
      fx: from.x[i],
      fy: from.y[i],
      tx: r.s.x[i],
      ty: r.s.y[i],
      t0: now,
      dur: Math.min(90 + r.dist * 55, 420),
      fell: r.fell,
      hole: r.hole,
      keys,
      d,
    };
    this.sound.slide();
  }

  private finishSlide(instant = false) {
    const sl = this.slide;
    if (!sl) return;
    for (const k of sl.keys) if (!k.done) this.collectKey(k.k);
    this.slide = null;
    const S = this.S;
    if (sl.fell) {
      const hx = this.ox + (sl.hole % this.L.w) * S + S / 2;
      const hy = this.oy + Math.floor(sl.hole / this.L.w) * S + S / 2;
      if (instant) {
        this.sound.meow();
        this.afterFall(sl.i);
      } else {
        this.falls.push({ i: sl.i, x: this.ox + sl.tx * S, y: this.oy + sl.ty * S, hx, hy, t0: performance.now() });
        this.sound.plop();
        this.sound.meow();
        this.burst(hx, hy, 0, 10, accent(this.L.pieces[sl.i].color));
      }
    } else {
      this.sound.bump();
      this.afterSettle();
    }
  }

  private collectKey(k: number) {
    const before = this.visuallyLocked();
    this.keyVis[k] = 0.999;
    const kc = this.L.keys[k];
    this.burst(this.ox + (kc % this.L.w) * this.S + this.S / 2, this.oy + Math.floor(kc / this.L.w) * this.S + this.S / 2, 2, 14, '#ffd23f');
    this.sound.key();
    if (before && !this.visuallyLocked()) {
      setTimeout(() => this.sound.unlock2(), 200);
      this.L.pieces.forEach((p, i) => {
        if (p.lock && !(this.s.gone & (1 << i))) {
          const c = this.pieceCenter(i);
          this.burst(c.x, c.y, 2, 12, '#ffd23f');
        }
      });
    }
  }

  /** Locks open when the sliding cat actually reaches the last key, not when the swipe starts. */
  private visuallyLocked() {
    return this.keyVis.some((v) => v === 1);
  }

  private afterFall(i: number) {
    const p = this.L.pieces[i];
    const color = p.color;
    const met = ['cat:' + color];
    const shape = shapeOf(p.cells);
    if (shape) met.push('shape:' + shape);
    if (!holeOpen(this.L, this.s, color) && this.holeVis[color] === 1) {
      this.holeVis[color] = 0.999;
      met.push('trick:close');
    }
    this.hooks.onDiscover(met);
    // sleepy cats that just woke up
    const g = goneCount(this.s);
    this.L.pieces.forEach((p, j) => {
      if (p.sleep && p.sleep === g && !(this.s.gone & (1 << j))) {
        const c = this.pieceCenter(j);
        this.burst(c.x, c.y, 2, 10, '#ffffff');
        this.lookDir[j] = 0;
        this.lookUntil[j] = performance.now() + 1500;
      }
    });
    this.afterSettle();
  }

  private afterSettle() {
    if (isWon(this.L, this.s)) {
      if (this.won) return;
      this.won = true;
      this.sound.win();
      for (let k = 0; k < 6; k++) {
        setTimeout(() => this.burst(this.cw * (0.15 + Math.random() * 0.7), this.ch * (0.2 + Math.random() * 0.3), 1, 24, ''), k * 120);
      }
      setTimeout(() => this.hooks.onWin(), 1100);
      return;
    }
    if (this.guided) {
      const r = solve(this.L, this.s, 20000);
      this.applyHint(r.status, r.moves[0] ?? null);
      return;
    }
    // Quietly check whether the board can still be solved.
    if (this.worker) this.worker.postMessage({ id: ++this.reqId, src: this.src, state: this.s, limit: 120000 });
    this.hintPending = false;
  }

  private onWorker(data: { id: number; status: string; move: Move | null }) {
    if (data.id !== this.reqId) return;
    if (this.hintPending) {
      this.hintPending = false;
      this.applyHint(data.status, data.move);
    } else if (data.status === 'dead') {
      this.hooks.onStuck(true);
    }
  }

  private applyHint(status: string, move: Move | null) {
    if (status === 'dead') {
      this.hooks.onStuck(true);
      return;
    }
    if (status === 'solved' && move) this.hint = { ...move, t0: performance.now() };
  }

  // ---------- effects ----------

  private pieceCenter(i: number) {
    const p = this.L.pieces[i];
    let x = 0;
    let y = 0;
    for (let k = 0; k < p.cells.length; k += 2) {
      x += p.cells[k];
      y += p.cells[k + 1];
    }
    const n = p.cells.length / 2;
    return { x: this.ox + (this.s.x[i] + x / n + 0.5) * this.S, y: this.oy + (this.s.y[i] + y / n + 0.5) * this.S };
  }

  private burst(x: number, y: number, kind: number, n: number, color: string) {
    const colors = ['#ff6b6b', '#ffd84a', '#4fd38b', '#5b8cff', '#ac7bff', '#ff86c8', '#3cc8dc'];
    for (let k = 0; k < n && this.particles.length < 300; k++) {
      const a = Math.random() * Math.PI * 2;
      const sp = (kind === 1 ? 260 : 120) * (0.4 + Math.random());
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - (kind === 0 ? 120 : kind === 1 ? 160 : 40),
        life: 0,
        max: kind === 1 ? 1.6 : 0.9 + Math.random() * 0.4,
        color: color || colors[k % colors.length],
        kind,
        rot: Math.random() * 6,
        vr: (Math.random() - 0.5) * 10,
        size: (kind === 1 ? 7 : kind === 0 ? 9 : 4) * (0.7 + Math.random() * 0.6) * Math.max(this.S / 70, 0.6),
      });
    }
  }

  // ---------- frame ----------

  private frame(now: number) {
    if (!this.running) return;
    const dt = Math.min((now - this.last) / 1000, 0.05);
    this.last = now;
    this.update(now, dt);
    this.draw(now);
    requestAnimationFrame((t) => this.frame(t));
  }

  private update(now: number, dt: number) {
    const sl = this.slide;
    if (sl) {
      const t = Math.min((now - sl.t0) / sl.dur, 1);
      for (const k of sl.keys) {
        if (!k.done && t >= k.frac) {
          k.done = true;
          this.collectKey(k.k);
        }
      }
      if (t >= 1) this.finishSlide();
    }
    for (let f = this.falls.length - 1; f >= 0; f--) {
      if (now - this.falls[f].t0 > 420) {
        const i = this.falls[f].i;
        this.falls.splice(f, 1);
        this.afterFall(i);
      }
    }
    for (let c = 0; c < this.holeVis.length; c++) {
      const v = this.holeVis[c];
      if (v > 0 && v < 1) this.holeVis[c] = Math.max(0, v - dt * 2.5);
    }
    for (let k = 0; k < this.keyVis.length; k++) {
      const v = this.keyVis[k];
      if (v > 0 && v < 1) this.keyVis[k] = Math.max(0, v - dt * 3);
    }
    const ps = this.particles;
    for (let k = ps.length - 1; k >= 0; k--) {
      const p = ps[k];
      p.life += dt;
      if (p.life >= p.max) {
        ps[k] = ps[ps.length - 1];
        ps.pop();
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += (p.kind === 1 ? 420 : p.kind === 0 ? 60 : 0) * dt;
      p.vx *= 0.98;
      p.rot += p.vr * dt;
    }
    for (let i = 0; i < this.blinkAt.length; i++) {
      if (now > this.blinkAt[i] + 150) this.blinkAt[i] = now + 2000 + Math.random() * 4500;
      if (now > this.idleAt[i] + IDLE_MS) {
        this.idleAt[i] = now + 8000 + Math.random() * 12000;
        let k = 1 + Math.floor(Math.random() * IDLE_KINDS);
        if (k === this.idleKind[i]) k = (k % IDLE_KINDS) + 1;
        this.idleKind[i] = k;
      }
    }
  }

  private draw(now: number) {
    const ctx = this.ctx;
    const S = this.S;
    const t = now / 1000;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    if (!this.L) return;
    const pad = Math.ceil(S * 0.4);
    ctx.drawImage(this.board, this.ox - pad, this.oy - pad, this.board.width / this.dpr, this.board.height / this.dpr);

    const selColor = this.selected >= 0 ? this.L.pieces[this.selected].color : this.hint ? this.L.pieces[this.hint.i].color : -1;
    for (let idx = 0; idx < this.L.hole.length; idx++) {
      const c = this.L.hole[idx];
      if (c < 0) continue;
      const pulse = c === selColor ? 0.5 + 0.5 * Math.sin(t * 8) : 0;
      drawHole(ctx, this.ox + (idx % this.L.w) * S, this.oy + Math.floor(idx / this.L.w) * S, S, c, this.holeVis[c], pulse);
    }
    for (let k = 0; k < this.L.keys.length; k++) {
      const v = this.keyVis[k];
      if (v <= 0) continue;
      const kc = this.L.keys[k];
      drawKey(ctx, this.ox + (kc % this.L.w) * S, this.oy + Math.floor(kc / this.L.w) * S, S, t, v < 1 ? 1 + (1 - v) * 0.8 : 1);
    }

    const g = goneCount(this.s);
    const sl = this.slide;
    const look: PieceLook = { look: -1, blink: false, asleep: 0, locked: false, happy: false, t, idle: 0, idleT: 0 };
    for (let i = 0; i < this.L.pieces.length; i++) {
      const isSliding = sl && sl.i === i;
      if (!isSliding && this.s.gone & (1 << i)) continue;
      if (this.falls.some((f) => f.i === i)) continue;
      const p = this.L.pieces[i];
      let x = this.s.x[i];
      let y = this.s.y[i];
      if (isSliding) {
        const e = ease(Math.min((now - sl.t0) / sl.dur, 1));
        x = sl.fx + (sl.tx - sl.fx) * e;
        y = sl.fy + (sl.ty - sl.fy) * e;
      }
      let px = this.ox + x * S;
      let py = this.oy + y * S;
      const w = this.wiggle;
      if (w && w.i === i) {
        const wt = (now - w.t0) / 350;
        if (wt >= 1) this.wiggle = null;
        else {
          const amp = Math.sin(wt * Math.PI * 6) * (1 - wt) * S * 0.08;
          if (w.d === 1 || w.d === 3) px += amp;
          else if (w.d === 0 || w.d === 2) py += amp;
          else py -= Math.abs(amp) * 1.5;
        }
      }
      look.look = now < this.lookUntil[i] ? this.lookDir[i] : -1;
      look.blink = now > this.blinkAt[i] && now < this.blinkAt[i] + 150;
      look.asleep = isAsleep(this.L, this.s, i) ? p.sleep - g : 0;
      look.locked = p.lock && this.visuallyLocked();
      look.happy = false;
      look.idle = 0;
      if (!isSliding && !look.asleep && !look.locked && now > this.idleAt[i]) {
        look.idle = this.idleKind[i];
        look.idleT = (now - this.idleAt[i]) / IDLE_MS;
      }
      drawCat(ctx, p, px, py, S, look);
    }
    for (const f of this.falls) {
      const ft = Math.min((now - f.t0) / 420, 1);
      const p = this.L.pieces[f.i];
      const sc = 1 - ease(ft);
      ctx.save();
      ctx.translate(f.hx, f.hy);
      ctx.rotate(ft * 2.5);
      ctx.scale(sc, sc);
      ctx.translate(-f.hx, -f.hy);
      look.look = -1;
      look.blink = false;
      look.asleep = 0;
      look.locked = false;
      look.happy = true;
      look.idle = 0;
      drawCat(ctx, p, f.x, f.y, S, look);
      ctx.restore();
    }

    this.drawParticles(ctx);

    const h = this.hint;
    if (h && !this.slide && !this.pointer) {
      const period = 1.8;
      const ht = ((now - h.t0) / 1000) % period / period;
      const c = this.pieceCenter(h.i);
      const move = ht < 0.25 ? 0 : ht < 0.7 ? ease((ht - 0.25) / 0.45) : 1;
      const alpha = ht < 0.1 ? ht / 0.1 : ht > 0.85 ? (1 - ht) / 0.15 : 1;
      const dist = S * 1.3;
      ctx.globalAlpha = alpha * 0.5;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = S * 0.12;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(c.x, c.y);
      ctx.lineTo(c.x + DX[h.d] * dist * move, c.y + DY[h.d] * dist * move);
      ctx.stroke();
      ctx.globalAlpha = alpha;
      drawHand(ctx, c.x + DX[h.d] * dist * move, c.y + DY[h.d] * dist * move, S * 1.2, ht > 0.15 && ht < 0.75 ? 1 : 0);
      ctx.globalAlpha = 1;
    }
  }

  private drawParticles(ctx: CanvasRenderingContext2D) {
    for (const p of this.particles) {
      const a = 1 - p.life / p.max;
      ctx.globalAlpha = Math.min(1, a * 1.5);
      ctx.fillStyle = p.color;
      if (p.kind === 1) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        ctx.restore();
      } else if (p.kind === 0) {
        drawHeart(ctx, p.x, p.y, p.size);
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * a, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }
}

function drawHeart(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.35);
  ctx.bezierCurveTo(x - s, y - s * 0.3, x - s * 0.4, y - s, x, y - s * 0.4);
  ctx.bezierCurveTo(x + s * 0.4, y - s, x + s, y - s * 0.3, x, y + s * 0.35);
  ctx.fill();
}
