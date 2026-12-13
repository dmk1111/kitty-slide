// Chapter plan: each chapter opens with its intro levels, then generated
// levels that use everything taught so far, sorted from easy to harder.

export interface GenConfig {
  count: number;
  w: [number, number];
  h: [number, number];
  colors: [number, number];
  perColor: [number, number];
  shapes: string[]; // weighted list, repeat a name to make it more likely
  stones: [number, number];
  voids: boolean;
  axis: number; // chance per piece of being stripy
  sleep: number; // chance per level of having a sleepy cat
  lock: number; // chance per level of having a lock and key
  require?: 'axis' | 'sleep' | 'lock' | 'big' | 'bar';
  moves: [number, number]; // shortest-solution length range
}

export interface Chapter {
  name: string;
  tutorials: string[];
  gen: GenConfig;
}

const SMALL = ['mono'];
const BARS = ['mono', 'mono', 'bar2', 'bar2'];
const BIG = ['mono', 'mono', 'bar2', 'bar2', 'bar3', 'L3', 'L3', 'L4', 'T4', 'sq'];

export const CHAPTERS: Chapter[] = [
  {
    name: 'First steps',
    tutorials: ['swipe', 'colors', 'edge', 'stone', 'helper'],
    gen: { count: 15, w: [5, 5], h: [5, 6], colors: [2, 3], perColor: [1, 1], shapes: SMALL, stones: [0, 2], voids: false, axis: 0, sleep: 0, lock: 0, moves: [3, 6] },
  },
  {
    name: 'Long cats',
    tutorials: ['bars'],
    gen: { count: 24, w: [5, 6], h: [5, 6], colors: [2, 3], perColor: [1, 2], shapes: BARS, stones: [0, 3], voids: false, axis: 0, sleep: 0, lock: 0, require: 'bar', moves: [4, 8] },
  },
  {
    name: 'Closing holes',
    tutorials: ['close'],
    gen: { count: 24, w: [5, 6], h: [6, 7], colors: [3, 4], perColor: [1, 2], shapes: BARS, stones: [1, 3], voids: true, axis: 0, sleep: 0, lock: 0, moves: [5, 9] },
  },
  {
    name: 'Big cats',
    tutorials: ['big'],
    gen: { count: 29, w: [6, 6], h: [6, 7], colors: [3, 4], perColor: [1, 2], shapes: BIG, stones: [0, 3], voids: true, axis: 0, sleep: 0, lock: 0, require: 'big', moves: [5, 10] },
  },
  {
    name: 'Stripy cats',
    tutorials: ['stripy'],
    gen: { count: 29, w: [6, 6], h: [6, 7], colors: [3, 4], perColor: [1, 2], shapes: BIG, stones: [0, 3], voids: true, axis: 0.35, sleep: 0, lock: 0, require: 'axis', moves: [5, 10] },
  },
  {
    name: 'Sleepy cats',
    tutorials: ['sleepy'],
    gen: { count: 29, w: [6, 6], h: [6, 7], colors: [3, 4], perColor: [1, 2], shapes: BIG, stones: [0, 3], voids: true, axis: 0.15, sleep: 1, lock: 0, require: 'sleep', moves: [6, 11] },
  },
  {
    name: 'Locks and keys',
    tutorials: ['key'],
    gen: { count: 34, w: [6, 7], h: [6, 7], colors: [3, 4], perColor: [1, 2], shapes: BIG, stones: [0, 3], voids: true, axis: 0.15, sleep: 0.25, lock: 1, require: 'lock', moves: [6, 12] },
  },
  {
    name: 'Cat party',
    tutorials: [],
    gen: { count: 105, w: [6, 7], h: [7, 8], colors: [3, 5], perColor: [1, 2], shapes: BIG, stones: [0, 4], voids: true, axis: 0.2, sleep: 0.35, lock: 0.35, moves: [7, 14] },
  },
];
