// Generates src/levels/generated.json. Every level is checked by the same BFS
// solver the game uses, so every level is guaranteed to be solvable.
// Run: node scripts/generate.ts [seed]

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { CHAPTERS, type GenConfig, type Mechanic } from '../src/levels/chapters.ts';
import { SHAPES, rotate } from '../src/shapes.ts';
import { parseLevel, initialState, solve, type LevelSrc } from '../src/engine.ts';

const PIECE_IDS = '0123456789abcdefghijlnopqrstuvwxyz';
const PLAIN = 'roygcbpm';
const FANCY = 'at'; // calico and tuxedo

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
  const palette = g.palette ?? PLAIN;
  let colors = palette.split('').sort(() => rnd() - 0.5).slice(0, nColors);
  if (g.special && rnd() < g.special && !colors.some((c) => FANCY.includes(c))) colors[0] = pick(FANCY.split(''));
  colors = [...new Set(colors)];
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
    const sleepers = ri(1, Math.min(g.sleepers ?? 1, nPieces - 1));
    for (let k = 0; k < sleepers; k++) {
      const i = ri(0, nPieces - 1);
      if (pieceFlags[i].some((f) => f[0] === 'z')) continue;
      pieceFlags[i].push('z' + ri(1, Math.min(k + 2, nPieces - 1)));
    }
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
  const has: Record<Mechanic, boolean> = {
    axis: flat.some((f) => f === 'h' || f === 'v'),
    sleep: flat.some((f) => f[0] === 'z'),
    lock: flat.includes('lock'),
    big: hasBig,
    bar: hasBar,
  };
  if (g.require && !g.require.every((m) => has[m])) return null;
  if (g.combo && [has.axis, has.sleep, has.lock, has.big].filter(Boolean).length < g.combo) return null;
  return { m: grid.map((r) => r.join('')), p: legend };
}

interface Candidate {
  src: LevelSrc;
  len: number;
  score: number;
}

const file = new URL('../src/levels/generated.json', import.meta.url);
const existing: LevelSrc[][] = !all && existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')).chapters : [];
const out: { chapters: LevelSrc[][] } = { chapters: [] };
const seen = new Set<string>(existing.flat().map((l) => l.m.join('/')));
for (const [ci, ch] of CHAPTERS.entries()) {
  const g = ch.gen;
  if (existing[ci]?.length) {
    out.chapters.push(existing[ci]);
    console.log(`chapter ${ci + 1} "${ch.name}": kept ${existing[ci].length} existing levels`);
    continue;
  }
  seed = (baseSeed + ci * 1000003) >>> 0;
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
writeFileSync(file, JSON.stringify(out));
