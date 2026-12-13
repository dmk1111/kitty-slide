import { AXIS_H, AXIS_V, type Level, type Piece } from './engine.ts';
import { shapeOf } from './shapes.ts';

const shapeCache = new WeakMap<Piece, string>();
function shapeName(p: Piece): string {
  let n = shapeCache.get(p);
  if (n === undefined) {
    n = shapeOf(p.cells) ?? '';
    shapeCache.set(p, n);
  }
  return n;
}

export interface CatColor {
  body: string;
  dark: string;
  light: string;
  pattern?: number; // PATTERN_CALICO or PATTERN_TUXEDO
}

export const PATTERN_CALICO = 1;
export const PATTERN_TUXEDO = 2;
const CALICO_ORANGE = '#f39a3d';
const CALICO_DARK = '#3d3546';
const CALICO_EDGE = '#e2cfb6';
const TUX_WHITE = '#fbf8ff';

export const PALETTE: CatColor[] = [
  { body: '#ff6b6b', dark: '#d94848', light: '#ff9c9c' }, // r
  { body: '#ffa23a', dark: '#de7d14', light: '#ffc47f' }, // o
  { body: '#ffd84a', dark: '#dcb21c', light: '#ffe995' }, // y
  { body: '#4fd38b', dark: '#2ead68', light: '#8ee8b5' }, // g
  { body: '#3cc8dc', dark: '#1ea2b6', light: '#86e0ec' }, // c
  { body: '#5b8cff', dark: '#3a66d9', light: '#97b6ff' }, // b
  { body: '#ac7bff', dark: '#8655dc', light: '#cbaeff' }, // p
  { body: '#ff86c8', dark: '#e05fa6', light: '#ffb6de' }, // m
  { body: '#ffffff', dark: '#d9c3a6', light: '#ffffff', pattern: PATTERN_CALICO }, // a: calico
  { body: '#3b3548', dark: '#221e2c', light: '#5d566d', pattern: PATTERN_TUXEDO }, // t: tuxedo
];

/** The colour that best stands for a cat family in particles and closed-hole paws. */
export function accent(color: number): string {
  const c = PALETTE[color];
  return c.pattern === PATTERN_CALICO ? CALICO_ORANGE : c.body;
}

const TAU = Math.PI * 2;

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Static layer: board frame, floor tiles and stones. */
export function drawBoard(ctx: CanvasRenderingContext2D, L: Level, S: number) {
  const pad = S * 0.16;
  ctx.fillStyle = 'rgba(80, 50, 120, 0.18)';
  for (let y = 0; y < L.h; y++)
    for (let x = 0; x < L.w; x++) {
      const i = y * L.w + x;
      if (L.floor[i] || L.stone[i]) {
        roundRect(ctx, x * S - pad, y * S - pad + S * 0.1, S + pad * 2, S + pad * 2, pad * 1.6);
        ctx.fill();
      }
    }
  ctx.fillStyle = '#fff4e6';
  for (let y = 0; y < L.h; y++)
    for (let x = 0; x < L.w; x++) {
      const i = y * L.w + x;
      if (L.floor[i] || L.stone[i]) {
        roundRect(ctx, x * S - pad, y * S - pad, S + pad * 2, S + pad * 2, pad * 1.6);
        ctx.fill();
      }
    }
  for (let y = 0; y < L.h; y++)
    for (let x = 0; x < L.w; x++) {
      const i = y * L.w + x;
      if (!L.floor[i] && !L.stone[i]) continue;
      ctx.fillStyle = (x + y) % 2 ? '#ffe7cc' : '#ffdcb8';
      roundRect(ctx, x * S + S * 0.04, y * S + S * 0.04, S * 0.92, S * 0.92, S * 0.18);
      ctx.fill();
      if (L.stone[i]) drawStone(ctx, x * S, y * S, S);
    }
}

export function drawStone(ctx: CanvasRenderingContext2D, x: number, y: number, S: number) {
  const cx = x + S / 2;
  const cy = y + S / 2;
  ctx.fillStyle = '#8a8296';
  ctx.beginPath();
  ctx.ellipse(cx, cy + S * 0.08, S * 0.4, S * 0.34, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#aaa2b8';
  ctx.beginPath();
  ctx.ellipse(cx, cy, S * 0.4, S * 0.33, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.ellipse(cx - S * 0.13, cy - S * 0.12, S * 0.12, S * 0.07, -0.5, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(70,60,90,0.25)';
  ctx.beginPath();
  ctx.arc(cx + S * 0.14, cy + S * 0.06, S * 0.05, 0, TAU);
  ctx.arc(cx - S * 0.02, cy + S * 0.14, S * 0.035, 0, TAU);
  ctx.fill();
}

export function drawPaw(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.beginPath();
  ctx.ellipse(cx, cy + r * 0.28, r * 0.5, r * 0.4, 0, 0, TAU);
  ctx.fill();
  const toes: number[][] = [[-0.55, -0.25], [-0.2, -0.6], [0.2, -0.6], [0.55, -0.25]];
  for (const [tx, ty] of toes) {
    ctx.beginPath();
    ctx.ellipse(cx + tx * r, cy + ty * r, r * 0.2, r * 0.25, tx * 0.6, 0, TAU);
    ctx.fill();
  }
}

export function drawHole(ctx: CanvasRenderingContext2D, x: number, y: number, S: number, color: number, open: number, pulse: number) {
  const cx = x + S / 2;
  const cy = y + S / 2;
  const c = PALETTE[color];
  if (open <= 0) {
    ctx.fillStyle = accent(color);
    ctx.globalAlpha = 0.35;
    drawPaw(ctx, cx, cy, S * 0.22);
    ctx.globalAlpha = 1;
    return;
  }
  const r = S * 0.4 * (0.6 + 0.4 * open) * (1 + pulse * 0.07);
  if (c.pattern) {
    // patterned families get a patchwork ring so their home is easy to spot
    const ring = c.pattern === PATTERN_CALICO ? [CALICO_ORANGE, CALICO_DARK, c.body] : [c.body, TUX_WHITE];
    const n = c.pattern === PATTERN_CALICO ? 6 : 8;
    for (let k = 0; k < n; k++) {
      ctx.fillStyle = ring[k % ring.length];
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, (k / n) * TAU, ((k + 1) / n) * TAU);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    ctx.fillStyle = c.body;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    ctx.fill();
  }
  const g = ctx.createRadialGradient(cx, cy - r * 0.2, r * 0.1, cx, cy, r * 0.78);
  g.addColorStop(0, '#120c1e');
  g.addColorStop(1, '#3b2a55');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.74 * open, 0, TAU);
  ctx.fill();
  ctx.fillStyle = c.pattern === PATTERN_TUXEDO ? TUX_WHITE : accent(color);
  ctx.globalAlpha = 0.55 * open;
  drawPaw(ctx, cx, cy + r * 0.05, r * 0.34);
  ctx.globalAlpha = 1;
}

export function drawKey(ctx: CanvasRenderingContext2D, x: number, y: number, S: number, t: number, scale = 1) {
  const cx = x + S / 2;
  const cy = y + S / 2 + Math.sin(t * 3) * S * 0.04;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.6);
  ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(255, 210, 60, 0.35)';
  ctx.beginPath();
  ctx.arc(0, 0, S * 0.42, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#f2b705';
  ctx.strokeStyle = '#b07d00';
  ctx.lineWidth = S * 0.035;
  ctx.beginPath();
  ctx.arc(-S * 0.16, 0, S * 0.13, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.fillRect(-S * 0.05, -S * 0.045, S * 0.32, S * 0.09);
  ctx.strokeRect(-S * 0.05, -S * 0.045, S * 0.32, S * 0.09);
  ctx.fillRect(S * 0.14, 0, S * 0.06, S * 0.12);
  ctx.fillRect(S * 0.22, 0, S * 0.05, S * 0.09);
  ctx.fillStyle = '#fff4e6';
  ctx.beginPath();
  ctx.arc(-S * 0.16, 0, S * 0.05, 0, TAU);
  ctx.fill();
  ctx.restore();
}

export interface PieceLook {
  look: number; // direction the eyes look: -1 none, else Dir
  blink: boolean;
  asleep: number; // cats still to go home before it wakes (0 = awake)
  locked: boolean;
  happy: boolean;
  t: number;
  idle: number; // IDLE_* animation playing, or 0
  idleT: number; // 0..1 progress of that animation
}

export const IDLE_TONGUE = 1;
export const IDLE_TAIL = 2;
export const IDLE_LICK = 3;
export const IDLE_EAR = 4;
export const IDLE_KINDS = 4;

/** Fades an idle animation in and out over its 0..1 lifetime. */
function envelope(t: number): number {
  return Math.max(0, Math.min(1, t / 0.18, (1 - t) / 0.18));
}

function faceCell(p: Piece): number {
  let best = 0;
  let bestScore = Infinity;
  let cx = 0;
  for (let k = 0; k < p.cells.length; k += 2) cx += p.cells[k];
  cx /= p.cells.length / 2;
  for (let k = 0; k < p.cells.length; k += 2) {
    const score = p.cells[k + 1] * 10 + Math.abs(p.cells[k] - cx);
    if (score < bestScore) {
      bestScore = score;
      best = k;
    }
  }
  return best;
}

function has(p: Piece, x: number, y: number): boolean {
  for (let k = 0; k < p.cells.length; k += 2) if (p.cells[k] === x && p.cells[k + 1] === y) return true;
  return false;
}

/** Draws a cat whose origin cell's top-left corner is at (ox, oy). */
export function drawCat(ctx: CanvasRenderingContext2D, p: Piece, ox: number, oy: number, S: number, look: PieceLook) {
  const c = PALETTE[p.color];
  const m = S * 0.07;
  const r = S * 0.3;
  const sleepyOrLocked = look.asleep > 0 || look.locked;
  const body = sleepyOrLocked ? mix(c.body, '#b8b0c4', 0.35) : c.body;
  const dark = sleepyOrLocked ? mix(c.dark, '#8f879c', 0.35) : c.dark;
  const fc = faceCell(p);
  const fx = ox + p.cells[fc] * S;
  const fy = oy + p.cells[fc + 1] * S;

  if (look.idle === IDLE_TAIL) drawTail(ctx, p, ox, oy, S, look, body, dark);

  // ears, behind the body (a calico has one orange and one dark ear)
  ctx.fillStyle = dark;
  for (const side of [-1, 1]) {
    const ex = fx + S / 2 + side * S * 0.24;
    if (c.pattern === PATTERN_CALICO) ctx.fillStyle = side < 0 ? CALICO_ORANGE : CALICO_DARK;
    ctx.beginPath();
    ctx.moveTo(ex - S * 0.15, fy + m + S * 0.12);
    ctx.lineTo(ex + side * S * 0.06, fy + m - S * 0.14);
    ctx.lineTo(ex + S * 0.15, fy + m + S * 0.12);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#ffb3c7';
  for (const side of [-1, 1]) {
    const ex = fx + S / 2 + side * S * 0.24;
    ctx.beginPath();
    ctx.moveTo(ex - S * 0.07, fy + m + S * 0.08);
    ctx.lineTo(ex + side * S * 0.05, fy + m - S * 0.06);
    ctx.lineTo(ex + S * 0.07, fy + m + S * 0.08);
    ctx.closePath();
    ctx.fill();
  }

  const kind = shapeName(p);
  if (kind === 'sq') drawFluff(ctx, p, ox, oy, S, m, body, dark, c.pattern === PATTERN_CALICO ? CALICO_EDGE : '');
  if (kind === 'L3') {
    const tip = c.pattern === PATTERN_CALICO ? CALICO_ORANGE : c.pattern === PATTERN_TUXEDO ? TUX_WHITE : mix(body, '#ffffff', 0.55);
    drawCurlTail(ctx, p, ox, oy, S, body, dark, tip, c.pattern === PATTERN_CALICO ? CALICO_EDGE : '');
  }

  // body: shadow pass then colour pass
  ctx.fillStyle = dark;
  ctx.fill(bodyPath(p, ox, oy + S * 0.07, S, m, r));
  const shape = bodyPath(p, ox, oy, S, m, r);
  if (c.pattern === PATTERN_CALICO && kind !== 'sq') {
    // a soft outline keeps the white calico visible on the cream floor; the body
    // is filled on top so only the outer edge of the line shows
    ctx.strokeStyle = '#d9c3a6';
    ctx.lineWidth = S * 0.05;
    ctx.stroke(shape);
  }
  ctx.fillStyle = body;
  ctx.fill(shape);
  if (c.pattern) drawCoat(ctx, p, ox, oy, S, fc, shape, c.pattern, sleepyOrLocked);

  // belly highlight on every cell
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  for (let k = 0; k < p.cells.length; k += 2) {
    const x = ox + p.cells[k] * S;
    const y = oy + p.cells[k + 1] * S;
    ctx.beginPath();
    ctx.ellipse(x + S * 0.32, y + S * 0.26, S * 0.13, S * 0.07, -0.6, 0, TAU);
    ctx.fill();
  }

  // stripes and arrows for stripy cats
  if (p.axis === AXIS_H || p.axis === AXIS_V) {
    ctx.strokeStyle = c.pattern === PATTERN_TUXEDO ? '#8a83a0' : c.pattern === PATTERN_CALICO ? '#d9873a' : dark;
    ctx.lineWidth = S * 0.06;
    ctx.lineCap = 'round';
    for (let k = 0; k < p.cells.length; k += 2) {
      const x = ox + p.cells[k] * S;
      const y = oy + p.cells[k + 1] * S;
      if (k === fc) continue;
      for (const o of [-0.17, 0.17]) {
        ctx.beginPath();
        if (p.axis === AXIS_H) {
          ctx.moveTo(x + S * 0.22, y + S * (0.5 + o));
          ctx.lineTo(x + S * 0.78, y + S * (0.5 + o));
        } else {
          ctx.moveTo(x + S * (0.5 + o), y + S * 0.22);
          ctx.lineTo(x + S * (0.5 + o), y + S * 0.78);
        }
        ctx.stroke();
      }
    }
    // arrows on the face cell sides
    ctx.fillStyle = c.pattern === PATTERN_TUXEDO ? '#ffd84a' : c.pattern === PATTERN_CALICO ? CALICO_DARK : '#ffffff';
    const ax = fx + S / 2;
    const ay = fy + S / 2;
    const a = S * 0.1;
    const arrows = p.axis === AXIS_H ? [[-1, 0], [1, 0]] : [[0, -1], [0, 1]];
    for (const [dx, dy] of arrows) {
      // tucked under the whiskers so they never cover the face
      const tx = ax + dx * S * (p.axis === AXIS_H ? 0.3 : 0.4);
      const ty = p.axis === AXIS_H ? fy + S * 0.83 : ay + dy * S * 0.4;
      ctx.beginPath();
      ctx.moveTo(tx + dx * a, ty + dy * a);
      ctx.lineTo(tx - dx * a + dy * a, ty - dy * a + dx * a);
      ctx.lineTo(tx - dx * a - dy * a, ty - dy * a - dx * a);
      ctx.closePath();
      ctx.fill();
    }
  }

  if (kind === 'bar2') drawStretchPaws(ctx, p, fc, ox, oy, S, c.pattern === PATTERN_TUXEDO ? TUX_WHITE : body, dark);
  if (kind === 'T4') drawHugArms(ctx, p, ox, oy, S, c.pattern === PATTERN_TUXEDO ? TUX_WHITE : body, dark);
  if (kind === 'sq') drawChestFluff(ctx, p, ox, oy, S, c.pattern === PATTERN_TUXEDO ? TUX_WHITE : mix(body, '#ffffff', 0.45));
  drawFamilyMark(ctx, p.color, fx, fy, S, kind === 'bar3');
  drawFace(ctx, fx, fy, S, look, c.pattern === PATTERN_TUXEDO, kind === 'mono' ? 1.15 : 1);
  if (kind === 'mono') drawTuft(ctx, fx, fy, S, dark);
  if (kind === 'bar3') drawCollar(ctx, fx, fy, S);
  if (kind === 'L4') drawBow(ctx, fx, fy, S);
  if (look.idle === IDLE_LICK || look.idle === IDLE_EAR) {
    drawIdlePaw(ctx, fx, fy, S, look, c.pattern === PATTERN_TUXEDO ? TUX_WHITE : body, dark);
  }

  if (look.asleep > 0) {
    ctx.fillStyle = '#5b4a7a';
    ctx.font = `bold ${S * 0.22}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const zt = (look.t * 0.8) % 1;
    ctx.globalAlpha = 1 - zt;
    ctx.fillText('z', fx + S * 0.8, fy + S * 0.12 - zt * S * 0.3);
    ctx.globalAlpha = 1;
    // badge with the number of cats it waits for
    const bx = fx + S * 0.86;
    const by = fy + S * 0.86;
    ctx.fillStyle = '#5b4a7a';
    ctx.beginPath();
    ctx.arc(bx, by, S * 0.17, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold ${S * 0.22}px system-ui, sans-serif`;
    ctx.fillText(String(look.asleep), bx, by + S * 0.01);
  }

  if (look.locked) drawPadlock(ctx, fx + S * 0.5, fy + S * 0.8, S * 0.8);
}

function drawFace(ctx: CanvasRenderingContext2D, x: number, y: number, S: number, look: PieceLook, darkFur: boolean, eye = 1) {
  const ink = darkFur ? '#ffffff' : '#2a2140';
  const ex = S * 0.18;
  const eyY = y + S * 0.44;
  const cx = x + S / 2;
  const busy = look.idle === IDLE_LICK || look.idle === IDLE_EAR ? envelope(look.idleT) > 0.5 : false;
  const closed = look.blink || look.asleep > 0;
  if (closed) {
    ctx.strokeStyle = ink;
    ctx.lineWidth = S * 0.045;
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(cx + side * ex, eyY - S * 0.02, S * 0.07, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }
  } else if (look.happy || busy) {
    ctx.strokeStyle = ink;
    ctx.lineWidth = S * 0.05;
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(cx + side * ex, eyY + S * 0.03, S * 0.07, 1.15 * Math.PI, 1.85 * Math.PI);
      ctx.stroke();
    }
  } else {
    const lx = look.look === 1 ? 1 : look.look === 3 ? -1 : 0;
    const ly = look.look === 2 ? 1 : look.look === 0 ? -1 : 0;
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(cx + side * ex, eyY, S * 0.1 * eye, S * 0.115 * eye, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#2a2140';
      ctx.beginPath();
      ctx.arc(cx + side * ex + lx * S * 0.035, eyY + ly * S * 0.035, S * 0.062 * eye, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx + side * ex + lx * S * 0.035 - S * 0.02, eyY + ly * S * 0.035 - S * 0.025, S * 0.022, 0, TAU);
      ctx.fill();
    }
  }
  // cheeks
  ctx.fillStyle = 'rgba(255, 120, 150, 0.35)';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(cx + side * S * 0.3, y + S * 0.6, S * 0.065, S * 0.045, 0, 0, TAU);
    ctx.fill();
  }
  // nose and mouth
  ctx.fillStyle = '#ff7aa2';
  ctx.beginPath();
  ctx.moveTo(cx - S * 0.045, y + S * 0.56);
  ctx.lineTo(cx + S * 0.045, y + S * 0.56);
  ctx.lineTo(cx, y + S * 0.61);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#2a2140';
  ctx.lineWidth = S * 0.03;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx - S * 0.045, y + S * 0.62, S * 0.045, 0, Math.PI);
  ctx.moveTo(cx + S * 0.09, y + S * 0.62);
  ctx.arc(cx + S * 0.045, y + S * 0.62, S * 0.045, 0, Math.PI);
  ctx.stroke();
  // tongue: a long one for the tongue trick, little licks while washing a paw
  let tongue = 0;
  if (look.idle === IDLE_TONGUE) tongue = envelope(look.idleT);
  else if (look.idle === IDLE_LICK) tongue = envelope(look.idleT) * Math.max(0, Math.sin(look.idleT * 28));
  if (tongue > 0.02) {
    ctx.fillStyle = '#ff5f8f';
    ctx.beginPath();
    ctx.ellipse(cx, y + S * (0.65 + 0.075 * tongue), S * 0.065, S * 0.1 * tongue, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e0407a';
    ctx.lineWidth = S * 0.012;
    ctx.beginPath();
    ctx.moveTo(cx, y + S * 0.66);
    ctx.lineTo(cx, y + S * (0.66 + 0.1 * tongue));
    ctx.stroke();
  }
  // whiskers
  ctx.strokeStyle = darkFur ? 'rgba(255, 255, 255, 0.7)' : 'rgba(42, 33, 64, 0.45)';
  ctx.lineWidth = S * 0.018;
  for (const side of [-1, 1]) {
    for (const dy of [-0.03, 0.03]) {
      ctx.beginPath();
      ctx.moveTo(cx + side * S * 0.16, y + S * (0.6 + dy));
      ctx.lineTo(cx + side * S * 0.4, y + S * (0.58 + dy * 2));
      ctx.stroke();
    }
  }
}

function drawPadlock(ctx: CanvasRenderingContext2D, cx: number, cy: number, S: number) {
  ctx.strokeStyle = '#6b6278';
  ctx.lineWidth = S * 0.06;
  ctx.beginPath();
  ctx.arc(cx, cy - S * 0.08, S * 0.1, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = '#f2b705';
  roundRect(ctx, cx - S * 0.16, cy - S * 0.1, S * 0.32, S * 0.24, S * 0.05);
  ctx.fill();
  ctx.strokeStyle = '#b07d00';
  ctx.lineWidth = S * 0.025;
  ctx.stroke();
  ctx.fillStyle = '#7a5600';
  ctx.beginPath();
  ctx.arc(cx, cy, S * 0.035, 0, TAU);
  ctx.fill();
}

export function drawHand(ctx: CanvasRenderingContext2D, x: number, y: number, S: number, press: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.35);
  const s = S * (1 - press * 0.12);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(s * 0.06, s * 0.5, s * 0.22, s * 0.1, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#3b2a55';
  ctx.lineWidth = s * 0.045;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-s * 0.07, 0);
  ctx.arc(0, 0, s * 0.07, Math.PI, 0);
  ctx.lineTo(s * 0.07, s * 0.2);
  ctx.quadraticCurveTo(s * 0.26, s * 0.18, s * 0.24, s * 0.32);
  ctx.lineTo(s * 0.2, s * 0.5);
  ctx.quadraticCurveTo(s * 0.05, s * 0.6, -s * 0.12, s * 0.52);
  ctx.lineTo(-s * 0.22, s * 0.3);
  ctx.quadraticCurveTo(-s * 0.24, s * 0.22, -s * 0.07, s * 0.26);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function mix(a: string, b: string, t: number): string {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const r = Math.round(((pa >> 16) & 255) * (1 - t) + ((pb >> 16) & 255) * t);
  const g = Math.round(((pa >> 8) & 255) * (1 - t) + ((pb >> 8) & 255) * t);
  const bl = Math.round((pa & 255) * (1 - t) + (pb & 255) * t);
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1);
}

function drawTail(ctx: CanvasRenderingContext2D, p: Piece, ox: number, oy: number, S: number, look: PieceLook, body: string, dark: string) {
  // the tail pokes out of the right side of the right-most, lowest cell
  let best = 0;
  for (let k = 2; k < p.cells.length; k += 2) {
    const a = p.cells[k] * 10 + p.cells[k + 1];
    const b = p.cells[best] * 10 + p.cells[best + 1];
    if (a > b) best = k;
  }
  const e = envelope(look.idleT);
  const wag = Math.sin(look.idleT * Math.PI * 6) * 0.6;
  const bx = ox + (p.cells[best] + 1) * S - S * 0.14;
  const by = oy + p.cells[best + 1] * S + S * 0.72;
  const len = S * 0.42 * e;
  const tipX = bx + Math.cos(-1.1 + wag) * len;
  const tipY = by + Math.sin(-1.1 + wag) * len;
  const ctrlX = bx + len * 0.75;
  const ctrlY = by + len * 0.1;
  ctx.lineCap = 'round';
  for (const [col, w] of [[dark, 0.16], [body, 0.1]] as [string, number][]) {
    ctx.strokeStyle = col;
    ctx.lineWidth = S * w;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
    ctx.stroke();
  }
}

function drawIdlePaw(ctx: CanvasRenderingContext2D, x: number, y: number, S: number, look: PieceLook, body: string, dark: string) {
  const e = envelope(look.idleT);
  if (e <= 0) return;
  const cx = x + S / 2;
  const rub = Math.sin(look.idleT * 26) * S * 0.025;
  const fromX = cx + S * 0.2;
  const fromY = y + S * 0.98;
  const toX = look.idle === IDLE_LICK ? cx + S * 0.1 : cx + S * 0.3;
  const toY = look.idle === IDLE_LICK ? y + S * 0.72 : y + S * 0.2;
  const px = fromX + (toX - fromX) * e + (look.idle === IDLE_EAR ? rub : 0);
  const py = fromY + (toY - fromY) * e + (look.idle === IDLE_LICK ? rub : 0);
  drawFurPaw(ctx, px, py, S * 0.12, -0.35, body, dark, true);
}

/**
 * A cat paw: a round palm with four toes, outlined as one silhouette. Toes point
 * along `angle` (0 = up). With `beans` the pink pads underneath show; otherwise
 * the paw is seen from above and only the creases between the toes show.
 */
function drawFurPaw(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, angle: number, fur: string, dark: string, beans: boolean) {
  const toes: [number, number, number][] = [[-0.74, -0.42, 0.36], [-0.27, -0.78, 0.39], [0.27, -0.78, 0.39], [0.74, -0.42, 0.36]];
  const shape = () => {
    ctx.beginPath();
    ctx.ellipse(0, 0.12, 0.98, 0.84, 0, 0, TAU);
    for (const [tx, ty, r] of toes) {
      ctx.moveTo(tx + r, ty);
      ctx.arc(tx, ty, r, 0, TAU);
    }
  };
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(s, s);
  shape();
  ctx.strokeStyle = dark;
  ctx.lineWidth = 0.32;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.fillStyle = fur;
  shape();
  ctx.fill();
  if (beans) {
    ctx.fillStyle = '#ff9fbb';
    ctx.beginPath();
    // the big heart-ish pad
    ctx.moveTo(0, -0.05);
    ctx.bezierCurveTo(0.35, -0.2, 0.62, 0.2, 0.42, 0.48);
    ctx.bezierCurveTo(0.25, 0.66, -0.25, 0.66, -0.42, 0.48);
    ctx.bezierCurveTo(-0.62, 0.2, -0.35, -0.2, 0, -0.05);
    ctx.fill();
    for (const [tx, ty] of toes) {
      ctx.beginPath();
      ctx.ellipse(tx * 0.95, ty + 0.02, 0.16, 0.19, tx * 0.5, 0, TAU);
      ctx.fill();
    }
  } else {
    ctx.strokeStyle = dark;
    ctx.lineWidth = 0.14;
    ctx.lineCap = 'round';
    for (const cx of [-0.5, 0, 0.5]) {
      ctx.beginPath();
      ctx.moveTo(cx * 1.05, cx ? -0.62 : -0.92);
      ctx.lineTo(cx * 0.9, cx ? -0.3 : -0.5);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** The outline of a cat body as one path, so patterns can be clipped to it. */
function bodyPath(p: Piece, ox: number, oy: number, S: number, m: number, r: number): Path2D {
  const path = new Path2D();
  for (let k = 0; k < p.cells.length; k += 2) {
    const cx = p.cells[k];
    const cy = p.cells[k + 1];
    const x = ox + cx * S + m;
    const y = oy + cy * S + m;
    const w = S - 2 * m;
    path.moveTo(x + r, y);
    path.arcTo(x + w, y, x + w, y + w, r);
    path.arcTo(x + w, y + w, x, y + w, r);
    path.arcTo(x, y + w, x, y, r);
    path.arcTo(x, y, x + w, y, r);
    path.closePath();
    const bx = ox + cx * S;
    const by = oy + cy * S;
    if (has(p, cx + 1, cy)) path.rect(bx + S / 2, by + m, S, S - 2 * m);
    if (has(p, cx, cy + 1)) path.rect(bx + m, by + S / 2, S - 2 * m, S);
    if (has(p, cx + 1, cy) && has(p, cx, cy + 1) && has(p, cx + 1, cy + 1)) path.rect(bx + S / 2, by + S / 2, S, S);
  }
  return path;
}

/** Calico patches or tuxedo white markings, clipped to the body. */
function drawCoat(ctx: CanvasRenderingContext2D, p: Piece, ox: number, oy: number, S: number, fc: number, shape: Path2D, pattern: number, dim: boolean) {
  ctx.save();
  ctx.clip(shape);
  if (dim) ctx.globalAlpha = 0.65;
  const fx = ox + p.cells[fc] * S;
  const fy = oy + p.cells[fc + 1] * S;
  if (pattern === PATTERN_CALICO) {
    for (let k = 0; k < p.cells.length; k += 2) {
      const x = ox + p.cells[k] * S;
      const y = oy + p.cells[k + 1] * S;
      if (k === fc) {
        ctx.fillStyle = CALICO_ORANGE;
        blob(ctx, x + S * 0.18, y + S * 0.18, S * 0.3);
        ctx.fillStyle = CALICO_DARK;
        blob(ctx, x + S * 0.86, y + S * 0.12, S * 0.22);
        continue;
      }
      // the same cell always gets the same patches, so the coat doesn't flicker
      const h = (p.cells[k] * 73 + p.cells[k + 1] * 151 + k * 31) % 97;
      ctx.fillStyle = h % 2 ? CALICO_ORANGE : CALICO_DARK;
      blob(ctx, x + S * (0.25 + (h % 5) * 0.12), y + S * (0.3 + (h % 3) * 0.18), S * (0.24 + (h % 4) * 0.03));
      if (h % 3 === 0) {
        ctx.fillStyle = h % 2 ? CALICO_DARK : CALICO_ORANGE;
        blob(ctx, x + S * 0.8, y + S * 0.82, S * 0.17);
      }
    }
  } else {
    ctx.fillStyle = TUX_WHITE;
    // muzzle and chest bib
    ctx.beginPath();
    ctx.ellipse(fx + S * 0.5, fy + S * 0.63, S * 0.21, S * 0.15, 0, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(fx + S * 0.5, fy + S * 0.5);
    ctx.lineTo(fx + S * 0.44, fy + S * 0.6);
    ctx.lineTo(fx + S * 0.56, fy + S * 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(fx + S * 0.5, fy + S * 1.0, S * 0.2, S * 0.17, 0, 0, TAU);
    ctx.fill();
    // white socks wherever the cat touches the ground
    for (let k = 0; k < p.cells.length; k += 2) {
      if (has(p, p.cells[k], p.cells[k + 1] + 1)) continue;
      const x = ox + p.cells[k] * S;
      const y = oy + p.cells[k + 1] * S;
      for (const px of [0.3, 0.7]) {
        ctx.beginPath();
        ctx.ellipse(x + S * px, y + S * 0.92, S * 0.11, S * 0.08, 0, 0, TAU);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

function blob(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 0.82, 0.4, 0, TAU);
  ctx.fill();
}

// ---------- what makes each shape and family special ----------

/** Fluffy cats: a soft, uneven fur edge all around the body. */
function drawFluff(ctx: CanvasRenderingContext2D, p: Piece, ox: number, oy: number, S: number, m: number, body: string, dark: string, outline: string) {
  // light cats get one soft outline around the fur silhouette instead of around the body,
  // so the fur reads as part of the cat
  const passes: [string, number, number][] = [[dark, S * 0.07, 0], [body, 0, 0]];
  if (outline) passes.splice(1, 0, [outline, 0, S * 0.025]);
  for (const [col, dy, grow] of passes) {
    ctx.fillStyle = col;
    ctx.beginPath();
    for (let k = 0; k < p.cells.length; k += 2) {
      const cx = p.cells[k];
      const cy = p.cells[k + 1];
      const x = ox + cx * S;
      const y = oy + cy * S + dy;
      // side start point, direction along the side, outward normal
      const sides: [boolean, number, number, number, number, number, number][] = [
        [!has(p, cx, cy - 1), x + m, y + m, 1, 0, 0, -1],
        [!has(p, cx, cy + 1), x + m, y + S - m, 1, 0, 0, 1],
        [!has(p, cx - 1, cy), x + m, y + m, 0, 1, -1, 0],
        [!has(p, cx + 1, cy), x + S - m, y + m, 0, 1, 1, 0],
      ];
      for (const [open, sx, sy, ax, ay, nx, ny] of sides) {
        if (!open) continue;
        let i = 0;
        for (let t = 0.12; t <= 0.89; t += 0.095, i++) {
          const rr = S * (i % 3 === 1 ? 0.085 : i % 3 === 2 ? 0.065 : 0.075);
          const out = S * (i % 2 ? 0.03 : 0.015);
          const bx = sx + ax * (S - 2 * m) * t + nx * out;
          const by = sy + ay * (S - 2 * m) * t + ny * out;
          ctx.moveTo(bx + rr + grow, by);
          ctx.arc(bx, by, rr + grow, 0, TAU);
        }
      }
    }
    ctx.fill();
  }
}

function drawChestFluff(ctx: CanvasRenderingContext2D, p: Piece, ox: number, oy: number, S: number, fluff: string) {
  // a soft fluffy tuft in the middle of the cat
  let x = 0;
  let y = 0;
  for (let k = 0; k < p.cells.length; k += 2) {
    x += p.cells[k];
    y += p.cells[k + 1];
  }
  const n = p.cells.length / 2;
  const cx = ox + (x / n + 0.5) * S;
  const cy = oy + (y / n + 0.5) * S + S * 0.28;
  ctx.fillStyle = fluff;
  for (const [dx, dy, r] of [[-0.14, 0, 0.11], [0, -0.04, 0.13], [0.14, 0, 0.11], [-0.07, 0.1, 0.1], [0.07, 0.1, 0.1]]) {
    ctx.beginPath();
    ctx.arc(cx + dx * S, cy + dy * S, r * S, 0, TAU);
    ctx.fill();
  }
}

/** Kittens: a little tuft of hair between the ears. */
function drawTuft(ctx: CanvasRenderingContext2D, x: number, y: number, S: number, dark: string) {
  ctx.strokeStyle = dark;
  ctx.lineWidth = S * 0.035;
  ctx.lineCap = 'round';
  for (const o of [-0.06, 0, 0.06]) {
    ctx.beginPath();
    ctx.moveTo(x + S * (0.5 + o), y + S * 0.13);
    ctx.quadraticCurveTo(x + S * (0.5 + o * 1.6), y + S * 0.02, x + S * (0.5 + o * 2.4 + 0.03), y + S * 0.0);
    ctx.stroke();
  }
}

/** Long cats: front paws stretched out at the far end. */
function drawStretchPaws(ctx: CanvasRenderingContext2D, p: Piece, fc: number, ox: number, oy: number, S: number, paw: string, dark: string) {
  const end = fc === 0 ? 2 : 0;
  const dx = Math.sign(p.cells[end] - p.cells[fc]);
  const dy = Math.sign(p.cells[end + 1] - p.cells[fc + 1]);
  const x = ox + (p.cells[end] + 0.5) * S;
  const y = oy + (p.cells[end + 1] + 0.5) * S;
  const angle = Math.atan2(dy, dx) + Math.PI / 2;
  for (const o of [-0.17, 0.17]) {
    const px = x + dx * S * 0.42 + (dy ? o * S : 0);
    const py = y + dy * S * 0.42 + (dx ? o * S + S * 0.12 : 0);
    drawFurPaw(ctx, px, py, S * 0.1, angle, paw, dark, false);
  }
}

/** Extra-long cats: a collar with a little golden bell. */
function drawCollar(ctx: CanvasRenderingContext2D, x: number, y: number, S: number) {
  ctx.strokeStyle = '#e94f6f';
  ctx.lineWidth = S * 0.06;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + S * 0.24, y + S * 0.8);
  ctx.quadraticCurveTo(x + S * 0.5, y + S * 0.9, x + S * 0.76, y + S * 0.8);
  ctx.stroke();
  ctx.fillStyle = '#f2b705';
  ctx.beginPath();
  ctx.arc(x + S * 0.5, y + S * 0.9, S * 0.065, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#7a5600';
  ctx.beginPath();
  ctx.arc(x + S * 0.5, y + S * 0.92, S * 0.018, 0, TAU);
  ctx.fill();
}

/**
 * Corner cats: a thick, tapered tail with a light tip that rises out of (or hangs
 * from) the arm next to the empty corner and curls gently inside that corner.
 */
function drawCurlTail(ctx: CanvasRenderingContext2D, p: Piece, ox: number, oy: number, S: number, body: string, dark: string, tip: string, outline: string) {
  let minX = 9;
  let minY = 9;
  for (let k = 0; k < p.cells.length; k += 2) {
    minX = Math.min(minX, p.cells[k]);
    minY = Math.min(minY, p.cells[k + 1]);
  }
  for (const [ex, ey] of [[minX, minY], [minX + 1, minY], [minX, minY + 1], [minX + 1, minY + 1]]) {
    if (has(p, ex, ey)) continue;
    // the arm below (tail stands up) or above (tail hangs down) the empty corner
    const up = has(p, ex, ey + 1);
    const v = up ? 1 : -1;
    const hx = has(p, ex + 1, ey) ? 1 : -1; // where the other arm is
    const side = -hx;
    const bx = ox + (ex + 0.5 + hx * 0.16) * S;
    const by = oy + (up ? ey + 1 : ey) * S + v * S * 0.14;
    const P = [
      [bx, by],
      [bx, by - v * S * 0.55],
      [bx + side * S * 0.46, by - v * S * 0.86],
      [bx + side * S * 0.36, by - v * S * 0.52],
    ];
    const at = (t: number) => {
      const u = 1 - t;
      const a = u * u * u;
      const b = 3 * u * u * t;
      const c = 3 * u * t * t;
      const d = t * t * t;
      return [a * P[0][0] + b * P[1][0] + c * P[2][0] + d * P[3][0], a * P[0][1] + b * P[1][1] + c * P[2][1] + d * P[3][1]];
    };
    const N = 18;
    const left: number[][] = [];
    const right: number[][] = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const [x0, y0] = at(Math.max(0, t - 0.01));
      const [x1, y1] = at(Math.min(1, t + 0.01));
      const len = Math.hypot(x1 - x0, y1 - y0) || 1;
      const nx = -(y1 - y0) / len;
      const ny = (x1 - x0) / len;
      const w = S * (0.115 - 0.035 * t); // 0.08 at the tip
      const [x, y] = at(t);
      left.push([x + nx * w, y + ny * w]);
      right.push([x - nx * w, y - ny * w]);
    }
    const end = at(1);
    const endW = S * 0.08; // = the half-width at t = 1
    const tail = new Path2D();
    tail.moveTo(left[0][0], left[0][1]);
    for (const [x, y] of left) tail.lineTo(x, y);
    // round end cap: sweep from the left edge, through the tip direction, to the right edge
    const [qx, qy] = at(0.98);
    const tl = Math.hypot(end[0] - qx, end[1] - qy) || 1;
    const tX = (end[0] - qx) / tl;
    const tY = (end[1] - qy) / tl;
    const nX = (left[N][0] - end[0]) / endW;
    const nY = (left[N][1] - end[1]) / endW;
    for (let k = 1; k < 10; k++) {
      const f = (k / 10) * Math.PI;
      tail.lineTo(end[0] + endW * (nX * Math.cos(f) + tX * Math.sin(f)), end[1] + endW * (nY * Math.cos(f) + tY * Math.sin(f)));
    }
    for (let i = N; i >= 0; i--) tail.lineTo(right[i][0], right[i][1]);
    tail.closePath();
    ctx.save();
    ctx.translate(0, S * 0.05);
    ctx.fillStyle = dark;
    ctx.fill(tail);
    ctx.restore();
    if (outline) {
      ctx.strokeStyle = outline;
      ctx.lineWidth = S * 0.05;
      ctx.lineJoin = 'round';
      ctx.stroke(tail);
    }
    ctx.fillStyle = body;
    ctx.fill(tail);
    // light fluffy tip
    ctx.save();
    ctx.clip(tail);
    ctx.fillStyle = tip;
    const [tx, ty] = at(0.84);
    ctx.beginPath();
    ctx.arc(tx, ty, S * 0.15, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
}

/** Tall corner cats: a ribbon bow on the head. */
function drawBow(ctx: CanvasRenderingContext2D, x: number, y: number, S: number) {
  const bx = x + S * 0.73;
  const by = y + S * 0.2;
  ctx.fillStyle = '#ff5f8f';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + side * S * 0.13, by - S * 0.08);
    ctx.lineTo(bx + side * S * 0.13, by + S * 0.08);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#e0407a';
  ctx.beginPath();
  ctx.arc(bx, by, S * 0.04, 0, TAU);
  ctx.fill();
}

/** Hug cats: paws at the ends of the open arms. */
function drawHugArms(ctx: CanvasRenderingContext2D, p: Piece, ox: number, oy: number, S: number, paw: string, dark: string) {
  const n = (x: number, y: number) => +has(p, x + 1, y) + +has(p, x - 1, y) + +has(p, x, y + 1) + +has(p, x, y - 1);
  let cx = 0;
  let cy = 0;
  for (let k = 0; k < p.cells.length; k += 2) {
    if (n(p.cells[k], p.cells[k + 1]) === 3) {
      cx = p.cells[k];
      cy = p.cells[k + 1];
    }
  }
  for (let k = 0; k < p.cells.length; k += 2) {
    const ex = p.cells[k];
    const ey = p.cells[k + 1];
    if (n(ex, ey) !== 1) continue;
    const dx = ex - cx;
    const dy = ey - cy;
    // only the two arms that face each other across the middle
    if (!has(p, cx - dx, cy - dy)) continue;
    const x = ox + (ex + 0.5 + dx * 0.42) * S;
    const y = oy + (ey + 0.5 + dy * 0.42) * S + (dx ? S * 0.05 : 0);
    drawFurPaw(ctx, x, y, S * 0.12, Math.atan2(dy, dx) + Math.PI / 2, paw, dark, true);
  }
}

/** A small mark that tells the colour families apart beyond their colour. */
function drawFamilyMark(ctx: CanvasRenderingContext2D, color: number, x: number, y: number, S: number, collar: boolean) {
  const cx = x + S / 2;
  ctx.lineCap = 'round';
  switch (color) {
    case 0: // Ruby: an explorer's scarf
      if (collar) return;
      ctx.fillStyle = '#ffe14d';
      ctx.beginPath();
      ctx.moveTo(x + S * 0.24, y + S * 0.8);
      ctx.quadraticCurveTo(cx, y + S * 0.9, x + S * 0.76, y + S * 0.8);
      ctx.lineTo(cx + S * 0.06, y + S * 0.93);
      ctx.lineTo(cx - S * 0.06, y + S * 0.93);
      ctx.closePath();
      ctx.fill();
      return;
    case 1: // Marmalade: tabby stripes on the forehead
      ctx.strokeStyle = '#c9650a';
      ctx.lineWidth = S * 0.035;
      for (const o of [-0.08, 0, 0.08]) {
        ctx.beginPath();
        ctx.moveTo(cx + o * S, y + S * 0.17);
        ctx.lineTo(cx + o * S * 0.7, y + S * 0.28);
        ctx.stroke();
      }
      return;
    case 2: // Butter: freckles
      ctx.fillStyle = '#c98a1a';
      for (const side of [-1, 1]) {
        for (const [dx, dy] of [[0.27, 0.54], [0.33, 0.58], [0.25, 0.6]]) {
          ctx.beginPath();
          ctx.arc(cx + side * dx * S, y + dy * S, S * 0.014, 0, TAU);
          ctx.fill();
        }
      }
      return;
    case 3: { // Clover: a sprout on the head
      ctx.strokeStyle = '#2b8a4f';
      ctx.lineWidth = S * 0.03;
      ctx.beginPath();
      ctx.moveTo(cx, y + S * 0.12);
      ctx.lineTo(cx, y - S * 0.02);
      ctx.stroke();
      ctx.fillStyle = '#7be0a4';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(cx + side * S * 0.06, y - S * 0.03, S * 0.06, S * 0.03, side * -0.5, 0, TAU);
        ctx.fill();
      }
      return;
    }
    case 4: // Splash: a water droplet
      ctx.fillStyle = '#b8f0ff';
      ctx.beginPath();
      ctx.moveTo(cx, y + S * 0.1);
      ctx.quadraticCurveTo(cx + S * 0.07, y + S * 0.22, cx, y + S * 0.25);
      ctx.quadraticCurveTo(cx - S * 0.07, y + S * 0.22, cx, y + S * 0.1);
      ctx.fill();
      return;
    case 5: // Blueberry: a little star
      drawStar(ctx, cx, y + S * 0.22, S * 0.07, '#fff6c2');
      return;
    case 6: { // Plum: a crescent moon
      ctx.fillStyle = '#fff6c2';
      ctx.beginPath();
      ctx.arc(cx, y + S * 0.22, S * 0.065, 0, TAU);
      ctx.fill();
      ctx.fillStyle = PALETTE[6].body;
      ctx.beginPath();
      ctx.arc(cx + S * 0.035, y + S * 0.2, S * 0.055, 0, TAU);
      ctx.fill();
      return;
    }
    case 7: { // Bubblegum: a heart
      ctx.fillStyle = '#ffffff';
      const hx = cx;
      const hy = y + S * 0.2;
      const h = S * 0.07;
      ctx.beginPath();
      ctx.moveTo(hx, hy + h * 0.9);
      ctx.bezierCurveTo(hx - h * 1.4, hy, hx - h * 0.6, hy - h * 0.9, hx, hy - h * 0.2);
      ctx.bezierCurveTo(hx + h * 0.6, hy - h * 0.9, hx + h * 1.4, hy, hx, hy + h * 0.9);
      ctx.fill();
      return;
    }
  }
}

function drawStar(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, col: string) {
  ctx.fillStyle = col;
  ctx.beginPath();
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (k * Math.PI) / 5;
    const rr = k % 2 ? r * 0.45 : r;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
}
