import type { LevelSrc } from '../engine.ts';
import { CHAPTERS } from './chapters.ts';
import { TUTORIALS, type Tutorial } from './tutorials.ts';
import generated from './generated.json';

export interface LevelEntry {
  src: LevelSrc;
  chapter: number;
  tutorial?: Tutorial;
}

export const LEVELS: LevelEntry[] = [];
export const CHAPTER_START: number[] = [];

const gen = (generated as { chapters: LevelSrc[][] }).chapters;
CHAPTERS.forEach((ch, ci) => {
  CHAPTER_START.push(LEVELS.length);
  for (const id of ch.tutorials) LEVELS.push({ src: TUTORIALS[id].level, chapter: ci, tutorial: TUTORIALS[id] });
  for (const src of gen[ci] ?? []) LEVELS.push({ src, chapter: ci });
});

export { CHAPTERS };
