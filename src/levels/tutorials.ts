import type { LevelSrc } from '../engine.ts';

// Hand-made intro levels. Each one teaches a single idea and is played in
// guided mode: a hand shows every move until the child takes over.

export interface Tutorial {
  id: string;
  text: string;
  level: LevelSrc;
}

export const TUTORIALS: Record<string, Tutorial> = {
  swipe: {
    id: 'swipe',
    text: 'Swipe the cat toward the hole of the same colour.',
    level: { m: ['.....', '.....', 'R..1.', '.....', '.....'], p: { '1': 'r' } },
  },
  colors: {
    id: 'colors',
    text: 'Every cat wants to go home to the hole of its own colour.',
    level: { m: ['R...1', '.....', '.....', '.....', '2...B'], p: { '1': 'r', '2': 'b' } },
  },
  edge: {
    id: 'edge',
    text: 'A cat keeps sliding until it bumps into something, so use the wall to stop it.',
    level: { m: ['....R', '.....', '.....', '.1...', '.....'], p: { '1': 'r' } },
  },
  stone: {
    id: 'stone',
    text: 'Stones stop sliding cats too, so you can use them to line up a shot.',
    level: { m: ['.....', '.....', '.R...', '.....', '#...1'], p: { '1': 'r' } },
  },
  helper: {
    id: 'helper',
    text: 'Cats can stop each other, so one cat can help another cat get home.',
    level: { m: ['....R', '..B..', '.....', '.....', '2..1.'], p: { '1': 'r', '2': 'b' } },
  },
  bars: {
    id: 'bars',
    text: 'Long cats slide just like little ones and go home the same way.',
    level: { m: ['.....', 'R.11.', '.....', '..2..', '..2.B'], p: { '1': 'r', '2': 'b' } },
  },
  close: {
    id: 'close',
    text: 'When every cat of a colour is home, that hole closes and other cats can slide over it.',
    level: { m: ['.....', 'B.R.2', '.....', '..1..', '.....'], p: { '1': 'r', '2': 'b' } },
  },
  big: {
    id: 'big',
    text: 'Big cats go home as soon as any part of them reaches their hole.',
    level: {
      m: ['......', 'R.11..', '..1...', '......', '.222..', '..2.B.'],
      p: { '1': 'r', '2': 'b' },
    },
  },
  stripy: {
    id: 'stripy',
    text: 'Stripy cats can only slide the way their stripes go.',
    level: { m: ['.....', '..B..', '.....', 'R..1.', '..2..'], p: { '1': 'r h', '2': 'b v' } },
  },
  sleepy: {
    id: 'sleepy',
    text: 'Sleepy cats wake up after other cats go home. The number shows how many cats they are waiting for.',
    level: { m: ['R...1', '.....', '.....', '.....', 'B...2'], p: { '1': 'r', '2': 'b z1' } },
  },
  patterns: {
    id: 'patterns',
    text: 'Calico and tuxedo cats have patterns instead of one colour. Each one goes home to the hole with its own pattern.',
    level: { m: ['A...1', '.....', '.....', '.....', '2...T'], p: { '1': 'a', '2': 't' } },
  },
  key: {
    id: 'key',
    text: 'A locked cat opens when another cat slides over the key.',
    level: { m: ['..B..', '.....', '..k..', '.....', 'R.2.1'], p: { '1': 'r lock', '2': 'b' } },
  },
};
