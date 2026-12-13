// Chapter plan: each chapter opens with its intro levels, then generated
// levels that use everything taught so far, sorted from easy to harder.

export type Mechanic = 'axis' | 'sleep' | 'lock' | 'big' | 'bar';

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
  require?: Mechanic[];
  combo?: number; // at least this many of stripy / sleepy / lock / big cats in one level
  sleepers?: number; // up to this many sleepy cats (default 1)
  palette?: string; // cat colours to pick from (default the 8 plain colours)
  special?: number; // chance per level of including a calico or tuxedo cat
  moves: [number, number]; // shortest-solution length range
}

export interface Chapter {
  name: string;
  story: string; // one line of the Cosy Hollow story, shown when the chapter starts
  tutorials: string[];
  gen: GenConfig;
}

const SMALL = ['mono'];
const BARS = ['mono', 'mono', 'bar2', 'bar2'];
const BIG = ['mono', 'mono', 'bar2', 'bar2', 'bar3', 'L3', 'L3', 'L4', 'T4', 'sq'];
const ALL = 'roygcbpmat'; // plain colours plus calico (a) and tuxedo (t)
const BIGGER = ['mono', 'bar2', 'bar2', 'bar3', 'bar3', 'L3', 'L3', 'L4', 'L4', 'T4', 'T4', 'sq'];

export const CHAPTERS: Chapter[] = [
  {
    name: 'First steps',
    story: 'The littlest kittens got lost first. Show them how to slide back home.',
    tutorials: ['swipe', 'colors', 'edge', 'stone', 'helper'],
    gen: { count: 15, w: [5, 5], h: [5, 6], colors: [2, 3], perColor: [1, 1], shapes: SMALL, stones: [0, 2], voids: false, axis: 0, sleep: 0, lock: 0, moves: [3, 6] },
  },
  {
    name: 'Long cats',
    story: 'The long cats were stretching in the sun when the wind came, and now they need help too.',
    tutorials: ['bars'],
    gen: { count: 24, w: [5, 6], h: [5, 6], colors: [2, 3], perColor: [1, 2], shapes: BARS, stones: [0, 3], voids: false, axis: 0, sleep: 0, lock: 0, require: ['bar'], moves: [4, 8] },
  },
  {
    name: 'Closing holes',
    story: 'When a whole family is home, they close their burrow door so nobody else falls in by mistake.',
    tutorials: ['close'],
    gen: { count: 24, w: [5, 6], h: [6, 7], colors: [3, 4], perColor: [1, 2], shapes: BARS, stones: [1, 3], voids: true, axis: 0, sleep: 0, lock: 0, moves: [5, 9] },
  },
  {
    name: 'Big cats',
    story: 'The big cats are slow and very cuddly, and they need lots of room to get home.',
    tutorials: ['big'],
    gen: { count: 29, w: [6, 6], h: [6, 7], colors: [3, 4], perColor: [1, 2], shapes: BIG, stones: [0, 3], voids: true, axis: 0, sleep: 0, lock: 0, require: ['big'], moves: [5, 10] },
  },
  {
    name: 'Stripy cats',
    story: 'The stripy cats only slide the way their stripes go, so plan their path carefully.',
    tutorials: ['stripy'],
    gen: { count: 29, w: [6, 6], h: [6, 7], colors: [3, 4], perColor: [1, 2], shapes: BIG, stones: [0, 3], voids: true, axis: 0.35, sleep: 0, lock: 0, require: ['axis'], moves: [5, 10] },
  },
  {
    name: 'Sleepy cats',
    story: 'Some kittens fell asleep in the meadow, and they will wake up when their friends get home.',
    tutorials: ['sleepy'],
    gen: { count: 29, w: [6, 6], h: [6, 7], colors: [3, 4], perColor: [1, 2], shapes: BIG, stones: [0, 3], voids: true, axis: 0.15, sleep: 1, lock: 0, require: ['sleep'], moves: [6, 11] },
  },
  {
    name: 'Locks and keys',
    story: 'The wind blew some garden gates shut. Find the golden key to let the kittens out.',
    tutorials: ['key'],
    gen: { count: 34, w: [6, 7], h: [6, 7], colors: [3, 4], perColor: [1, 2], shapes: BIG, stones: [0, 3], voids: true, axis: 0.15, sleep: 0.25, lock: 1, require: ['lock'], moves: [6, 12] },
  },
  {
    name: 'Cat party',
    story: 'Everybody is out in the meadow at once, so let\'s bring the whole party home.',
    tutorials: [],
    gen: { count: 105, w: [6, 7], h: [7, 8], colors: [3, 5], perColor: [1, 2], shapes: BIG, stones: [0, 4], voids: true, axis: 0.2, sleep: 0.35, lock: 0.35, moves: [7, 14] },
  },
  // Mixed chapters: every level combines ideas the earlier chapters taught one at a time.
  {
    name: 'Stripy sleepyheads',
    story: 'Calico and tuxedo cousins came to visit, and some stripy cats dozed off on the way.',
    tutorials: ['patterns'],
    gen: { count: 40, w: [6, 7], h: [7, 8], colors: [3, 4], perColor: [1, 2], shapes: BIG, stones: [0, 3], voids: true, axis: 0.35, sleep: 1, sleepers: 2, lock: 0, require: ['axis', 'sleep'], palette: ALL, special: 0.75, moves: [8, 13] },
  },
  {
    name: 'Keys and stripes',
    story: 'The stripy cats are stuck behind locked gates, so pick up the key in the right order.',
    tutorials: [],
    gen: { count: 40, w: [6, 7], h: [7, 8], colors: [3, 4], perColor: [1, 2], shapes: BIG, stones: [0, 3], voids: true, axis: 0.35, sleep: 0.2, lock: 1, require: ['axis', 'lock'], palette: ALL, special: 0.75, moves: [8, 13] },
  },
  {
    name: 'Sleepy locks',
    story: 'Sleepy kittens and locked gates are both waiting, so choose carefully who goes home first.',
    tutorials: [],
    gen: { count: 40, w: [6, 7], h: [7, 8], colors: [3, 4], perColor: [1, 2], shapes: BIG, stones: [0, 3], voids: true, axis: 0.15, sleep: 1, sleepers: 2, lock: 1, require: ['sleep', 'lock'], palette: ALL, special: 0.75, moves: [8, 14] },
  },
  {
    name: 'Big cat mix',
    story: 'The biggest cats in Cosy Hollow join the game, and every level mixes three tricks at once.',
    tutorials: [],
    gen: { count: 40, w: [7, 7], h: [7, 8], colors: [3, 4], perColor: [1, 2], shapes: BIGGER, stones: [0, 3], voids: true, axis: 0.3, sleep: 0.6, lock: 0.6, require: ['big'], combo: 3, palette: ALL, special: 0.75, moves: [9, 14] },
  },
  {
    name: 'Cat masters',
    story: 'Only the cleverest cat helpers get this far, and every trick you learned comes together here.',
    tutorials: [],
    gen: { count: 40, w: [7, 7], h: [8, 8], colors: [4, 5], perColor: [1, 2], shapes: BIGGER, stones: [1, 4], voids: true, axis: 0.3, sleep: 0.7, sleepers: 2, lock: 0.7, combo: 3, palette: ALL, special: 0.75, moves: [10, 16] },
  },
];
