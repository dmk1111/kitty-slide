// Draws the launcher icon layers with the game's own renderer, so the icon always matches the game.
// Open /scripts/icon/index.html?layer=bg|fg|full on the Vite dev server; scripts/icon/build.sh
// screenshots each layer with headless Chrome and writes the Android resources.
import { drawCat, drawHole, mix } from '../../src/render.ts';
import { AXIS_ANY, type Piece } from '../../src/engine.ts';

export type Layer = 'bg' | 'fg' | 'full';

let HERO = 1; // the orange (Marmalade) family
export const setHero = (c: number) => { HERO = c; };

const LOOK = { look: 1, blink: false, asleep: 0, locked: false, happy: false, t: 0, idle: 0, idleT: 0 };
const cat = (color: number, cells: number[]): Piece => ({ color, cells, x: 0, y: 0, lock: false, sleep: 0, axis: AXIS_ANY });

/** Draws one layer on a square canvas of side W (Android: 108dp, the middle 66dp is always visible). */
export function drawIcon(ctx: CanvasRenderingContext2D, W: number, layer: Layer) {
  const u = W / 108; // one dp
  if (layer !== 'fg') {
    const g = ctx.createLinearGradient(0, 0, W * 0.4, W);
    g.addColorStop(0, '#ffc8e1');
    g.addColorStop(1, '#b9a4ff');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, W);
    // a soft glow behind the hero
    const r = ctx.createRadialGradient(W * 0.45, W * 0.42, 0, W * 0.45, W * 0.42, W * 0.5);
    r.addColorStop(0, 'rgba(255,255,255,0.55)');
    r.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = r;
    ctx.fillRect(0, 0, W, W);
  }
  if (layer === 'bg') return;
  // speed lines behind the sliding kitten
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineCap = 'round';
  ctx.lineWidth = 3 * u;
  for (const [y, x0, x1] of [[47, 23, 29], [55, 21, 29], [63, 23, 29]]) {
    ctx.beginPath();
    ctx.moveTo(x0 * u, y * u);
    ctx.lineTo(x1 * u, y * u);
    ctx.stroke();
  }
  drawHole(ctx, 61 * u, 51 * u, 25 * u, HERO, 1, 0);
  // the kitten, leaning into the slide
  ctx.save();
  ctx.translate(49 * u, 56 * u);
  ctx.rotate(-0.12);
  drawCat(ctx, cat(HERO, [0, 0]), -18 * u, -19 * u, 36 * u, { ...LOOK, happy: true });
  ctx.restore();
  // a little heart floating up from the hole
  heart(ctx, 77 * u, 42 * u, 4.5 * u, '#ff6f9f');
}

function heart(ctx: CanvasRenderingContext2D, x: number, y: number, h: number, col: string) {
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(x, y + h * 0.9);
  ctx.bezierCurveTo(x - h * 1.4, y, x - h * 0.6, y - h * 0.9, x, y - h * 0.2);
  ctx.bezierCurveTo(x + h * 0.6, y - h * 0.9, x + h * 1.4, y, x, y + h * 0.9);
  ctx.fill();
}
