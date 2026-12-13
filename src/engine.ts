// Pure rules engine shared by the game, the solver, the level generator and the tests.
//
// Rules (Kitty Slide's own design):
// - A swipe slides one cat in a straight line until something stops it.
// - Stones, the board edge, other cats and holes of a different colour stop a cat.
// - A cat drops into its own colour's hole as soon as any part of it reaches that hole.
// - When every cat of a colour is home, that colour's hole closes and becomes floor.
// - Stripy cats only slide along their stripes (left/right or up/down).
// - Sleepy cats wake up once enough other cats have gone home.
// - Locked cats open when every key on the board has been collected; a key is
//   collected by sliding any cat over it.

export type Dir = 0 | 1 | 2 | 3; // up, right, down, left
export const DX = [0, 1, 0, -1];
export const DY = [-1, 0, 1, 0];

// Eight plain colours, then the patterned cats: a = calico, t = tuxedo.
export const COLORS = 'roygcbpmat';
export const AXIS_ANY = 0;
export const AXIS_H = 1;
export const AXIS_V = 2;

export interface Piece {
  color: number;
  cells: number[]; // flat [dx0, dy0, dx1, dy1, ...] relative to the piece origin
  x: number;
  y: number;
  lock: boolean;
  sleep: number;
  axis: number;
}

export interface Level {
  w: number;
  h: number;
  floor: Uint8Array; // 1 = playable floor (stones and void are 0)
  stone: Uint8Array; // 1 = stone (drawn as a rock)
  hole: Int8Array; // -1 = no hole, otherwise colour index
  keys: number[]; // cell indices
  pieces: Piece[];
  colorCount: number[]; // pieces per colour
  tut?: string;
}

export interface State {
  x: number[];
  y: number[];
  gone: number; // bitmask of pieces that are home
  keys: number; // bitmask of keys collected
}

export interface LevelSrc {
  m: string[];
  p: Record<string, string>;
  t?: string;
}

const PIECE_IDS = '0123456789abcdefghijlnopqrstuvwxyz';

export function parseLevel(src: LevelSrc): Level {
  const h = src.m.length;
  const w = Math.max(...src.m.map((r) => r.length));
  const n = w * h;
  const floor = new Uint8Array(n);
  const stone = new Uint8Array(n);
  const hole = new Int8Array(n).fill(-1);
  const keys: number[] = [];
  const cellsById: Record<string, number[]> = {};
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const ch = src.m[y][x] ?? ' ';
      const i = y * w + x;
      if (ch === ' ') continue;
      if (ch === '#') {
        stone[i] = 1;
        continue;
      }
      floor[i] = 1;
      if (ch === '.') continue;
      if (ch === 'k') {
        keys.push(i);
        continue;
      }
      const ci = COLORS.indexOf(ch.toLowerCase());
      if (ch >= 'A' && ch <= 'Z' && ci >= 0) {
        hole[i] = ci;
        continue;
      }
      if (PIECE_IDS.includes(ch)) {
        (cellsById[ch] ??= []).push(x, y);
        continue;
      }
      throw new Error(`Unknown map char "${ch}"`);
    }
  }
  const pieces: Piece[] = [];
  const colorCount = new Array(COLORS.length).fill(0);
  for (const id of Object.keys(cellsById).sort()) {
    const spec = src.p[id];
    if (!spec) throw new Error(`Piece "${id}" has no legend`);
    const parts = spec.split(' ');
    const color = COLORS.indexOf(parts[0]);
    if (color < 0) throw new Error(`Bad colour in "${spec}"`);
    const raw = cellsById[id];
    let mx = Infinity;
    let my = Infinity;
    for (let k = 0; k < raw.length; k += 2) {
      mx = Math.min(mx, raw[k]);
      my = Math.min(my, raw[k + 1]);
    }
    const cells: number[] = [];
    for (let k = 0; k < raw.length; k += 2) cells.push(raw[k] - mx, raw[k + 1] - my);
    let sleep = 0;
    let axis = AXIS_ANY;
    let lock = false;
    for (const f of parts.slice(1)) {
      if (f === 'lock') lock = true;
      else if (f === 'h') axis = AXIS_H;
      else if (f === 'v') axis = AXIS_V;
      else if (f[0] === 'z') sleep = Number(f.slice(1));
      else throw new Error(`Bad flag "${f}"`);
    }
    pieces.push({ color, cells, x: mx, y: my, lock, sleep, axis });
    colorCount[color]++;
  }
  if (pieces.length > 30) throw new Error('Too many pieces');
  return { w, h, floor, stone, hole, keys, pieces, colorCount, tut: src.t };
}

export function initialState(L: Level): State {
  return { x: L.pieces.map((p) => p.x), y: L.pieces.map((p) => p.y), gone: 0, keys: 0 };
}

export function goneCount(s: State): number {
  let c = 0;
  for (let g = s.gone; g; g &= g - 1) c++;
  return c;
}

export function isWon(L: Level, s: State): boolean {
  return s.gone === (1 << L.pieces.length) - 1;
}

export function holeOpen(L: Level, s: State, color: number): boolean {
  for (let i = 0; i < L.pieces.length; i++) {
    if (L.pieces[i].color === color && !(s.gone & (1 << i))) return true;
  }
  return false;
}

export function isLocked(L: Level, s: State, i: number): boolean {
  return L.pieces[i].lock && s.keys !== (1 << L.keys.length) - 1;
}

export function isAsleep(L: Level, s: State, i: number): boolean {
  return L.pieces[i].sleep > goneCount(s);
}

export function canTry(L: Level, s: State, i: number, d: Dir): boolean {
  if (s.gone & (1 << i)) return false;
  if (isLocked(L, s, i) || isAsleep(L, s, i)) return false;
  const a = L.pieces[i].axis;
  if (a === AXIS_H && (d === 0 || d === 2)) return false;
  if (a === AXIS_V && (d === 1 || d === 3)) return false;
  return true;
}

export interface StepResult {
  s: State;
  dist: number;
  fell: boolean;
  hole: number; // cell index of the hole it fell into, or -1
  keysGot: number[]; // key indices collected on the way
}

/** Builds an occupancy grid: cell -> piece index, -1 when free. */
export function occupancy(L: Level, s: State): Int8Array {
  const occ = new Int8Array(L.w * L.h).fill(-1);
  for (let i = 0; i < L.pieces.length; i++) {
    if (s.gone & (1 << i)) continue;
    const c = L.pieces[i].cells;
    for (let k = 0; k < c.length; k += 2) occ[(s.y[i] + c[k + 1]) * L.w + s.x[i] + c[k]] = i;
  }
  return occ;
}

/**
 * Slides piece i in direction d. Returns null if it cannot move at all
 * (blocked, locked, asleep or wrong axis).
 */
export function step(L: Level, s: State, i: number, d: Dir, occ?: Int8Array): StepResult | null {
  if (!canTry(L, s, i, d)) return null;
  const grid = occ ?? occupancy(L, s);
  const p = L.pieces[i];
  const c = p.cells;
  const dx = DX[d];
  const dy = DY[d];
  let x = s.x[i];
  let y = s.y[i];
  let dist = 0;
  let fell = false;
  let holeCell = -1;
  let keys = s.keys;
  const keysGot: number[] = [];
  const myHoleOpen = true; // the moving cat is not home yet, so its hole is open
  for (;;) {
    const nx = x + dx;
    const ny = y + dy;
    let ok = true;
    let onHole = -1;
    for (let k = 0; k < c.length; k += 2) {
      const ax = nx + c[k];
      const ay = ny + c[k + 1];
      if (ax < 0 || ay < 0 || ax >= L.w || ay >= L.h) {
        ok = false;
        break;
      }
      const idx = ay * L.w + ax;
      if (!L.floor[idx]) {
        ok = false;
        break;
      }
      const o = grid[idx];
      if (o >= 0 && o !== i) {
        ok = false;
        break;
      }
      const hc = L.hole[idx];
      if (hc >= 0) {
        if (hc === p.color && myHoleOpen) onHole = idx;
        else if (holeOpen(L, s, hc)) {
          ok = false;
          break;
        }
      }
    }
    if (!ok) break;
    x = nx;
    y = ny;
    dist++;
    for (let kk = 0; kk < L.keys.length; kk++) {
      if (keys & (1 << kk)) continue;
      const kc = L.keys[kk];
      const kx = kc % L.w;
      const ky = (kc / L.w) | 0;
      for (let k = 0; k < c.length; k += 2) {
        if (x + c[k] === kx && y + c[k + 1] === ky) {
          keys |= 1 << kk;
          keysGot.push(kk);
          break;
        }
      }
    }
    if (onHole >= 0) {
      fell = true;
      holeCell = onHole;
      break;
    }
  }
  if (dist === 0) return null;
  const nxArr = s.x.slice();
  const nyArr = s.y.slice();
  nxArr[i] = x;
  nyArr[i] = y;
  return {
    s: { x: nxArr, y: nyArr, gone: fell ? s.gone | (1 << i) : s.gone, keys },
    dist,
    fell,
    hole: holeCell,
    keysGot,
  };
}

export function stateKey(s: State): string {
  let k = s.gone.toString(36) + ':' + s.keys.toString(36);
  for (let i = 0; i < s.x.length; i++) {
    if (s.gone & (1 << i)) continue;
    k += ',' + s.x[i] + '.' + s.y[i];
  }
  return k;
}

export interface Move {
  i: number;
  d: Dir;
}

export interface SolveResult {
  status: 'solved' | 'dead' | 'unknown';
  moves: Move[];
  explored: number;
}

/** Breadth-first search for the shortest solution from s. */
export function solve(L: Level, s0: State, limit = 200000): SolveResult {
  if (isWon(L, s0)) return { status: 'solved', moves: [], explored: 0 };
  const parent = new Map<string, { prev: string; move: Move } | null>();
  const k0 = stateKey(s0);
  parent.set(k0, null);
  let frontier: State[] = [s0];
  let frontierKeys: string[] = [k0];
  let explored = 0;
  const n = L.pieces.length;
  while (frontier.length) {
    const next: State[] = [];
    const nextKeys: string[] = [];
    for (let f = 0; f < frontier.length; f++) {
      const s = frontier[f];
      const sk = frontierKeys[f];
      const occ = occupancy(L, s);
      for (let i = 0; i < n; i++) {
        if (s.gone & (1 << i)) continue;
        for (let d = 0 as Dir; d < 4; d = (d + 1) as Dir) {
          const r = step(L, s, i, d, occ);
          if (!r) continue;
          const k = stateKey(r.s);
          if (parent.has(k)) continue;
          parent.set(k, { prev: sk, move: { i, d } });
          if (isWon(L, r.s)) {
            const moves: Move[] = [];
            let cur: string = k;
            for (;;) {
              const e = parent.get(cur);
              if (!e) break;
              moves.push(e.move);
              cur = e.prev;
            }
            return { status: 'solved', moves: moves.reverse(), explored };
          }
          next.push(r.s);
          nextKeys.push(k);
        }
      }
      explored++;
      if (parent.size > limit) return { status: 'unknown', moves: [], explored };
    }
    frontier = next;
    frontierKeys = nextKeys;
  }
  return { status: 'dead', moves: [], explored };
}
