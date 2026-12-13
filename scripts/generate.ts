// Generates src/levels/generated.json. Every level is checked by the same BFS
// solver the game uses, so every level is guaranteed to be solvable.
// Run: node scripts/generate.ts [seed]

import { writeFileSync } from 'node:fs';
import { CHAPTERS, type GenConfig } from '../src/levels/chapters.ts';
import { COLORS, parseLevel, initialState, solve, type LevelSrc } from '../src/engine.ts';

const PIECE_IDS = '0123456789abcdefghijlnopqrstuvwxyz';

const SHAPES: Record<string, number[][]> = {
  mono: [[0, 0]],
  bar2: [[0, 0], [1, 0]],
  bar3: [[0, 0], [1, 0], [2, 0]],
  L3: [[0, 0], [1, 0], [0, 1]],
  L4: [[0, 0], [0, 1], [0, 2], [1, 2]],
  T4: [[0, 0], [1, 0], [2, 0], [1, 1]],
  sq: [[0, 0], [1, 0], [0, 1], [1, 1]],
};

let seed = Number(process.argv[2] ?? 20261213) >>> 0;
function rnd(): number {
  seed = (seed + 0x6d2b79f5) >>> 0;
  let t = seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const ri = (a: number, b: number) => a + Math.floor(rnd() * (b - a + 1));
const pick = <T>(arr: T[]): T => arr[Math.floor(rnd() * arr.length)];

function rotate(cells: number[][], r: number): number[][] {
  let c = cells.map(([x, y]) => [x, y]);
  for (let k = 0; k < r; k++) c = c.map(([x, y]) => [-y, x]);
  const mx = Math.min(...c.map((p) => p[0]));
  const my = Math.min(...c.map((p) => p[1]));
  return c.map(([x, y]) => [x - mx, y - my]);
}

function tryMake(g: GenConfig): LevelSrc | null {
  const w = ri(g.w[0], g.w[1]);
  const h = ri(g.h[0], g.h[1]);
  const grid: string[][] = Array.from({ length: h }, () => Array(w).fill('.'));
  if (g.voids && rnd() < 0.4) {
    const corners = [[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1]];
    for (const [x, y] of corners) if (rnd() < 0.5) grid[y][x] = ' ';
  }
  const free = () => {
    const out: number[][] = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (grid[y][x] === '.') out.push([x, y]);
    return out;
  };
  for (let s = ri(g.stones[0], g.stones[1]); s > 0; s--) {
    const [x, y] = pick(free());
    grid[y][x] = '#';
  }
  const nColors = ri(g.colors[0], g.colors[1]);
  const colors = COLORS.split('').sort(() => rnd() - 0.5).slice(0, nColors);
  for (const c of colors) {
    const f = free();
    const edge = f.filter(([x, y]) => x === 0 || y === 0 || x === w - 1 || y === h - 1);
    const [x, y] = pick(rnd() < 0.6 && edge.length ? edge : f);
    grid[y][x] = c.toUpperCase();
  }
  const legend: Record<string, string> = {};
  const pieceFlags: string[][] = [];
  let id = 0;
  let hasBig = false;
  let hasBar = false;
  for (const c of colors) {
    for (let k = ri(g.perColor[0], g.perColor[1]); k > 0; k--) {
      const shapeName = pick(g.shapes);
      const shape = rotate(SHAPES[shapeName], ri(0, 3));
      let placed = false;
      for (let attempt = 0; attempt < 40 && !placed; attempt++) {
        const ox = ri(0, w - 1);
        const oy = ri(0, h - 1);
        if (shape.every(([x, y]) => grid[oy + y]?.[ox + x] === '.')) {
          const ch = PIECE_IDS[id++];
          for (const [x, y] of shape) grid[oy + y][ox + x] = ch;
          legend[ch] = c;
          const flags: string[] = [];
          if (rnd() < g.axis) {
            const wide = Math.max(...shape.map((p) => p[0]));
            const tall = Math.max(...shape.map((p) => p[1]));
            flags.push(wide > tall ? 'h' : tall > wide ? 'v' : rnd() < 0.5 ? 'h' : 'v');
          }
          pieceFlags.push(flags);
          if (shape.length >= 3) hasBig = true;
          if (shape.length === 2) hasBar = true;
          placed = true;
        }
      }
      if (!placed) return null;
    }
  }
  const nPieces = id;
  if (nPieces < 2) return null;
  if (rnd() < g.sleep) {
    const i = ri(0, nPieces - 1);
    pieceFlags[i].push('z' + ri(1, Math.min(2, nPieces - 1)));
  }
  if (rnd() < g.lock) {
    const f = free();
    if (!f.length) return null;
    const [x, y] = pick(f);
    grid[y][x] = 'k';
    const candidates = pieceFlags.map((fl, i) => i).filter((i) => !pieceFlags[i].some((f2) => f2[0] === 'z'));
    if (!candidates.length) return null;
    pieceFlags[pick(candidates)].push('lock');
  }
  for (let i = 0; i < nPieces; i++) {
    const ch = PIECE_IDS[i];
    legend[ch] = [legend[ch], ...pieceFlags[i]].join(' ');
  }
  const flat = pieceFlags.flat();
  if (g.require === 'axis' && !flat.some((f) => f === 'h' || f === 'v')) return null;
  if (g.require === 'sleep' && !flat.some((f) => f[0] === 'z')) return null;
  if (g.require === 'lock' && !flat.includes('lock')) return null;
  if (g.require === 'big' && !hasBig) return null;
  if (g.require === 'bar' && !hasBar) return null;
  return { m: grid.map((r) => r.join('')), p: legend };
}

interface Candidate {
  src: LevelSrc;
  len: number;
  score: number;
}

const out: { chapters: LevelSrc[][] } = { chapters: [] };
const seen = new Set<string>();
for (const [ci, ch] of CHAPTERS.entries()) {
  const g = ch.gen;
  const found: Candidate[] = [];
  let tries = 0;
  const started = Date.now();
  while (found.length < g.count && tries < 400000) {
    tries++;
    const src = tryMake(g);
    if (!src) continue;
    const key = src.m.join('/');
    if (seen.has(key)) continue;
    const L = parseLevel(src);
    const r = solve(L, initialState(L), 120000);
    if (r.status !== 'solved') continue;
    const len = r.moves.length;
    const n = L.pieces.length;
    if (len < g.moves[0] || len > g.moves[1]) continue;
    if (len < n + 1) continue; // at least one cat needs a setup move
    seen.add(key);
    found.push({ src, len, score: len * 2 + n + (L.keys.length ? 1 : 0) });
  }
  found.sort((a, b) => a.score - b.score);
  out.chapters.push(found.map((f) => f.src));
  const lens = found.map((f) => f.len);
  console.log(`chapter ${ci + 1} "${ch.name}": ${found.length}/${g.count} levels, moves ${Math.min(...lens)}-${Math.max(...lens)}, ${tries} tries, ${((Date.now() - started) / 1000).toFixed(1)}s`);
}
writeFileSync(new URL('../src/levels/generated.json', import.meta.url), JSON.stringify(out));
