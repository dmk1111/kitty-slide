import { AXIS_H, AXIS_V, type Level, type Piece } from './engine.ts';

export const PALETTE = [
  { body: '#ff6b6b', dark: '#d94848', light: '#ff9c9c' }, // r
  { body: '#ffa23a', dark: '#de7d14', light: '#ffc47f' }, // o
  { body: '#ffd84a', dark: '#dcb21c', light: '#ffe995' }, // y
  { body: '#4fd38b', dark: '#2ead68', light: '#8ee8b5' }, // g
  { body: '#3cc8dc', dark: '#1ea2b6', light: '#86e0ec' }, // c
  { body: '#5b8cff', dark: '#3a66d9', light: '#97b6ff' }, // b
  { body: '#ac7bff', dark: '#8655dc', light: '#cbaeff' }, // p
  { body: '#ff86c8', dark: '#e05fa6', light: '#ffb6de' }, // m
];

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

function drawStone(ctx: CanvasRenderingContext2D, x: number, y: number, S: number) {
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
    ctx.fillStyle = c.body;
    ctx.globalAlpha = 0.35;
    drawPaw(ctx, cx, cy, S * 0.22);
    ctx.globalAlpha = 1;
    return;
  }
  const r = S * 0.4 * (0.6 + 0.4 * open) * (1 + pulse * 0.07);
  ctx.fillStyle = c.body;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.fill();
  const g = ctx.createRadialGradient(cx, cy - r * 0.2, r * 0.1, cx, cy, r * 0.78);
  g.addColorStop(0, '#120c1e');
  g.addColorStop(1, '#3b2a55');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.74 * open, 0, TAU);
  ctx.fill();
  ctx.fillStyle = c.body;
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

  // ears, behind the body
  ctx.fillStyle = dark;
  for (const side of [-1, 1]) {
    const ex = fx + S / 2 + side * S * 0.24;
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

  // body: shadow pass then colour pass
  for (let pass = 0; pass < 2; pass++) {
    ctx.fillStyle = pass === 0 ? dark : body;
    const dy = pass === 0 ? S * 0.07 : 0;
    for (let k = 0; k < p.cells.length; k += 2) {
      const cx = p.cells[k];
      const cy = p.cells[k + 1];
      const x = ox + cx * S;
      const y = oy + cy * S + dy;
      roundRect(ctx, x + m, y + m, S - 2 * m, S - 2 * m, r);
      ctx.fill();
      if (has(p, cx + 1, cy)) ctx.fillRect(x + S / 2, y + m, S, S - 2 * m);
      if (has(p, cx, cy + 1)) ctx.fillRect(x + m, y + S / 2, S - 2 * m, S);
      if (has(p, cx + 1, cy) && has(p, cx, cy + 1) && has(p, cx + 1, cy + 1)) ctx.fillRect(x + S / 2, y + S / 2, S, S);
    }
  }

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
    ctx.strokeStyle = dark;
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
    ctx.fillStyle = '#ffffff';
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

  drawFace(ctx, fx, fy, S, look);
  if (look.idle === IDLE_LICK || look.idle === IDLE_EAR) drawIdlePaw(ctx, fx, fy, S, look, body, dark);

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

function drawFace(ctx: CanvasRenderingContext2D, x: number, y: number, S: number, look: PieceLook) {
  const ex = S * 0.18;
  const eyY = y + S * 0.44;
  const cx = x + S / 2;
  const busy = look.idle === IDLE_LICK || look.idle === IDLE_EAR ? envelope(look.idleT) > 0.5 : false;
  const closed = look.blink || look.asleep > 0;
  if (closed) {
    ctx.strokeStyle = '#2a2140';
    ctx.lineWidth = S * 0.045;
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(cx + side * ex, eyY - S * 0.02, S * 0.07, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }
  } else if (look.happy || busy) {
    ctx.strokeStyle = '#2a2140';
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
      ctx.ellipse(cx + side * ex, eyY, S * 0.1, S * 0.115, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#2a2140';
      ctx.beginPath();
      ctx.arc(cx + side * ex + lx * S * 0.035, eyY + ly * S * 0.035, S * 0.062, 0, TAU);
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
  ctx.strokeStyle = 'rgba(42, 33, 64, 0.45)';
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
  ctx.fillStyle = body;
  ctx.strokeStyle = dark;
  ctx.lineWidth = S * 0.025;
  ctx.beginPath();
  ctx.ellipse(px, py, S * 0.11, S * 0.09, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffb3c7';
  ctx.beginPath();
  ctx.ellipse(px, py + S * 0.015, S * 0.04, S * 0.03, 0, 0, Math.PI * 2);
  ctx.fill();
  for (const o of [-0.05, 0, 0.05]) {
    ctx.beginPath();
    ctx.arc(px + S * o, py - S * 0.045 + Math.abs(o) * S * 0.4, S * 0.018, 0, Math.PI * 2);
    ctx.fill();
  }
}
