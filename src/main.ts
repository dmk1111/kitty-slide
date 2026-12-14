import { Sound } from './audio.ts';
import { Game } from './game.ts';
import { CHAPTERS, CHAPTER_START, LEVELS } from './levels/index.ts';
import {
  discover,
  foundCount,
  hasUnseenPages,
  introShown,
  isDone,
  isFound,
  isOpen,
  markBookSeen,
  markDone,
  markIntroShown,
  nextLevel,
} from './progress.ts';
import { drawCat, drawHole, drawKey, drawStone } from './render.ts';
import { AXIS_ANY, AXIS_H, AXIS_V, type Piece } from './engine.ts';
import { KIND_TITLES, PAGES, STORY, STORY_TITLE, type PageKind } from './book.ts';
import { SHAPES } from './shapes.ts';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const sound = new Sound();
const total = LEVELS.length;
let current = 0;
let stuck = false;
let idleTimer = 0;
let newPages: string[] = [];

const bubble = $('bubble');
const undoBtn = $<HTMLButtonElement>('undo');
const hintBtn = $<HTMLButtonElement>('hint');

const game = new Game($<HTMLCanvasElement>('board'), sound, {
  onWin() {
    markDone(current);
    const praise = ['Well done!', 'Purrfect!', 'Great job!', 'You did it!', 'Super!', 'Hooray!'];
    $('win-text').textContent = praise[Math.floor(Math.random() * praise.length)];
    const names = newPages.map((id) => PAGES.find((p) => p.id === id)?.name).filter(Boolean);
    $('win-new').textContent = names.length ? `New in your Kitty Book: ${names.join(', ')}!` : '';
    $('win-new').hidden = !names.length;
    $('win').hidden = false;
    bubble.hidden = true;
  },
  onDiscover(ids) {
    const fresh = discover(ids.filter((id) => PAGES.some((p) => p.id === id)));
    newPages.push(...fresh);
  },
  onStuck(s) {
    stuck = s;
    undoBtn.classList.toggle('pulse', s);
    showBubble();
  },
  onMove() {
    undoBtn.disabled = false;
    hintBtn.classList.remove('pulse');
    armIdle();
  },
});

function showBubble() {
  const tut = LEVELS[current]?.tutorial;
  if (stuck) {
    bubble.textContent = 'Oh no, the cats are stuck! Tap the undo arrow to go back.';
    bubble.hidden = false;
  } else if (tut && $('win').hidden) {
    bubble.textContent = tut.text;
    bubble.hidden = false;
  } else {
    bubble.hidden = true;
  }
}

function armIdle() {
  clearTimeout(idleTimer);
  if (LEVELS[current].tutorial) return;
  idleTimer = window.setTimeout(() => hintBtn.classList.add('pulse'), 30000);
}

// ---------- screens and the Android back button ----------

type ScreenName = 'home' | 'levels' | 'game' | 'book';

function show(name: ScreenName) {
  for (const el of document.querySelectorAll('.screen')) el.classList.toggle('active', el.id === name);
  if (name === 'game') game.start();
  else {
    game.stop();
    clearTimeout(idleTimer);
  }
  if (name === 'levels') buildLevelList();
  if (name === 'home') updateHome();
  if (name === 'book') buildBook();
}

function go(name: ScreenName) {
  const cur = (history.state && history.state.s) || 'home';
  if (cur === name) history.replaceState({ s: name }, '');
  else history.pushState({ s: name }, '');
  show(name);
}

window.addEventListener('popstate', (e) => show((e.state && e.state.s) || 'home'));
history.replaceState({ s: 'home' }, '');
for (const b of document.querySelectorAll('[data-back]')) b.addEventListener('click', () => history.back());

// ---------- game screen ----------

// Dev server only (stripped from production builds): lets a browser test script drive the game.
if (import.meta.env.DEV) Object.assign(window, { __ks: { game, startLevel: (i: number) => startLevel(i), LEVELS, CHAPTER_START } });

function startLevel(i: number) {
  current = Math.max(0, Math.min(i, total - 1));
  const entry = LEVELS[current];
  $('level-label').textContent = String(current + 1);
  $('win').hidden = true;
  stuck = false;
  undoBtn.classList.remove('pulse');
  hintBtn.classList.remove('pulse');
  undoBtn.disabled = true;
  hintBtn.style.visibility = entry.tutorial ? 'hidden' : 'visible';
  newPages = [];
  go('game');
  game.load(entry.src, !!entry.tutorial);
  showBubble();
  armIdle();
  if (CHAPTER_START[entry.chapter] === current && !introShown(entry.chapter)) showStory(entry.chapter);
}

// ---------- story cards ----------

function showStory(chapter: number) {
  const ch = CHAPTERS[chapter];
  $('story-title').textContent = chapter === 0 ? STORY_TITLE : ch.name;
  const text = $('story-text');
  text.textContent = '';
  for (const line of chapter === 0 ? [...STORY, ch.story] : [ch.story]) {
    const p = document.createElement('p');
    p.textContent = line;
    text.appendChild(p);
  }
  drawScene($<HTMLCanvasElement>('story-art'), chapter);
  bubble.hidden = true;
  $('story').hidden = false;
  $('story-go').onclick = () => {
    sound.unlock();
    sound.tap();
    markIntroShown(chapter);
    $('story').hidden = true;
    showBubble();
  };
}

/** A little meadow scene: a burrow door and a few kittens, different for each chapter. */
function drawScene(c: HTMLCanvasElement, chapter: number) {
  const ctx = setupCanvas(c, 300, 110);
  const S = 64;
  const colors = [[0, 5, 2], [3, 1, 6], [7, 0, 4], [5, 2, 3], [1, 6, 0], [4, 7, 2], [6, 3, 5], [2, 4, 7], [8, 9, 1], [9, 5, 8], [8, 7, 9], [9, 3, 8], [8, 9, 0]][chapter % 13];
  drawHole(ctx, 222, 30, S, colors[0], 1, 0);
  drawCat(ctx, mk(colors[0], [0, 0]), 18, 34, S, { ...LOOK, look: 1 });
  drawCat(ctx, mk(colors[1], [0, 0]), 86, 40, S, { ...LOOK, happy: true });
  drawCat(ctx, mk(colors[2], [0, 0]), 150, 30, S, { ...LOOK, look: 1, asleep: chapter === 5 ? 1 : 0 });
}

const LOOK = { look: -1, blink: false, asleep: 0, locked: false, happy: false, t: 0, idle: 0, idleT: 0 };
const mk = (color: number, cells: number[], axis = AXIS_ANY, lock = false, sleep = 0): Piece => ({ color, cells, x: 0, y: 0, lock, sleep, axis });

function setupCanvas(c: HTMLCanvasElement, w: number, h: number) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  c.width = w * dpr;
  c.height = h * dpr;
  const ctx = c.getContext('2d')!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  return ctx;
}

// ---------- Kitty Book ----------

$('to-book').addEventListener('click', () => {
  sound.unlock();
  sound.tap();
  go('book');
});

function buildBook() {
  const root = $('book-pages');
  root.textContent = '';
  const story = document.createElement('section');
  story.className = 'book-story';
  const h = document.createElement('h3');
  h.textContent = STORY_TITLE;
  story.appendChild(h);
  for (const line of STORY) {
    const p = document.createElement('p');
    p.textContent = line;
    story.appendChild(p);
  }
  root.appendChild(story);
  const count = document.createElement('p');
  count.className = 'book-count';
  count.textContent = `You have found ${foundCount()} of ${PAGES.length} pages.`;
  root.appendChild(count);
  for (const kind of ['cat', 'shape', 'trick'] as PageKind[]) {
    const sec = document.createElement('section');
    sec.className = 'book-section';
    const t = document.createElement('h3');
    t.textContent = KIND_TITLES[kind];
    const grid = document.createElement('div');
    grid.className = 'pages';
    for (const page of PAGES.filter((p) => p.kind === kind)) {
      const open = isFound(page.id);
      const card = document.createElement('article');
      card.className = open ? 'page' : 'page locked';
      const c = document.createElement('canvas');
      drawPage(c, page.id, open);
      const name = document.createElement('h4');
      name.textContent = open ? page.name : '???';
      const text = document.createElement('p');
      text.textContent = open ? page.text : 'Keep playing to find this page.';
      card.append(c, name, text);
      grid.appendChild(card);
    }
    sec.append(t, grid);
    root.appendChild(sec);
  }
  markBookSeen();
}

function drawPage(c: HTMLCanvasElement, id: string, open: boolean) {
  const W = 200;
  const H = 110;
  const ctx = setupCanvas(c, W, H);
  if (!open) {
    ctx.globalAlpha = 0.22;
    ctx.filter = 'grayscale(1)';
  }
  const [kind, what] = id.split(':');
  if (kind === 'cat') {
    const color = Number(what);
    drawCat(ctx, mk(color, [0, 0]), 22, 18, 76, { ...LOOK, look: 1 });
    drawHole(ctx, 108, 20, 76, color, 1, 0);
  } else if (kind === 'shape') {
    const cells = SHAPES[what];
    const w = Math.max(...cells.map((p) => p[0])) + 1;
    const h = Math.max(...cells.map((p) => p[1])) + 1;
    const S = Math.min((W - 20) / w, (H - 14) / h, 70);
    const color = Object.keys(SHAPES).indexOf(what) % 8;
    drawCat(ctx, mk(color, cells.flat()), (W - w * S) / 2, (H - h * S) / 2 + 4, S, { ...LOOK, happy: true });
  } else if (what === 'stone') {
    drawStone(ctx, 30, 20, 70);
    drawCat(ctx, mk(2, [0, 0]), 100, 20, 70, { ...LOOK, look: 3 });
  } else if (what === 'close') {
    drawHole(ctx, 30, 20, 70, 5, 0, 0);
    drawCat(ctx, mk(3, [0, 0]), 100, 20, 70, { ...LOOK, look: 3 });
  } else if (what === 'axis') {
    drawCat(ctx, mk(6, [0, 0, 1, 0], AXIS_H), 10, 24, 62, LOOK);
    drawCat(ctx, mk(4, [0, 0, 0, 1], AXIS_V), 140, 0, 54, LOOK);
  } else if (what === 'sleep') {
    drawCat(ctx, mk(7, [0, 0], AXIS_ANY, false, 2), 60, 18, 76, { ...LOOK, asleep: 2 });
  } else if (what === 'lock') {
    drawCat(ctx, mk(0, [0, 0], AXIS_ANY, true), 22, 18, 76, { ...LOOK, locked: true });
    drawKey(ctx, 110, 18, 76, 0);
  }
  ctx.globalAlpha = 1;
  ctx.filter = 'none';
}

undoBtn.addEventListener('click', () => {
  sound.unlock();
  game.undo();
  undoBtn.disabled = !game.canUndo();
});
$('restart').addEventListener('click', () => {
  sound.unlock();
  sound.tap();
  game.restart();
  undoBtn.disabled = true;
});
hintBtn.addEventListener('click', () => {
  sound.unlock();
  hintBtn.classList.remove('pulse');
  game.requestHint();
});
$('next').addEventListener('click', () => {
  sound.unlock();
  sound.tap();
  if (current + 1 < total) startLevel(current + 1);
  else go('levels');
});

// ---------- home ----------

function updateHome() {
  const n = nextLevel(total);
  $('play-label').textContent = isDone(0) ? `Play ${n + 1}` : 'Play';
  $('mute-icon').setAttribute('href', sound.muted ? '#i-mute' : '#i-sound');
  $('book-dot').hidden = !hasUnseenPages();
}

$('play').addEventListener('click', () => {
  sound.unlock();
  sound.tap();
  startLevel(nextLevel(total));
});
$('to-levels').addEventListener('click', () => {
  sound.unlock();
  sound.tap();
  go('levels');
});
$('mute').addEventListener('click', () => {
  sound.unlock();
  sound.setMuted(!sound.muted);
  updateHome();
});

function drawLogo() {
  const c = $<HTMLCanvasElement>('logo');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  c.width = 320 * dpr;
  c.height = 200 * dpr;
  const ctx = c.getContext('2d')!;
  ctx.scale(dpr, dpr);
  const S = 74;
  const look = { ...LOOK, happy: true };
  drawHole(ctx, 236, 110, S, 5, 1, 0);
  drawCat(ctx, mk(0, [0, 0]), 14, 100, S, { ...look, happy: false, look: 1 });
  drawCat(ctx, mk(3, [0, 0, 1, 0]), 88, 100, S, { ...look, happy: false, look: 1 });
  drawCat(ctx, mk(2, [0, 0]), 120, 26, S, look);
}

// ---------- level list ----------

function buildLevelList() {
  const list = $('level-list');
  list.textContent = '';
  const next = nextLevel(total);
  let currentBtn: HTMLElement | null = null;
  CHAPTERS.forEach((ch, ci) => {
    const sec = document.createElement('section');
    sec.className = 'chapter';
    const h = document.createElement('h3');
    h.textContent = ch.name;
    const blurb = document.createElement('p');
    blurb.className = 'chapter-story';
    blurb.textContent = ch.story;
    const grid = document.createElement('div');
    grid.className = 'grid';
    const end = ci + 1 < CHAPTER_START.length ? CHAPTER_START[ci + 1] : total;
    for (let i = CHAPTER_START[ci]; i < end; i++) {
      const b = document.createElement('button');
      b.className = 'lvl';
      if (LEVELS[i].tutorial) b.classList.add('tut');
      if (isDone(i)) b.classList.add('done');
      if (i === next && !isDone(i)) {
        b.classList.add('current');
        currentBtn = b;
      }
      if (isOpen(i, total)) {
        b.textContent = String(i + 1);
        b.addEventListener('click', () => {
          sound.unlock();
          sound.tap();
          startLevel(i);
        });
      } else {
        b.disabled = true;
        b.innerHTML = '<svg><use href="#i-lock"/></svg>';
      }
      grid.appendChild(b);
    }
    sec.append(h, blurb, grid);
    list.appendChild(sec);
  });
  const target = currentBtn as HTMLElement | null;
  if (target) requestAnimationFrame(() => target.scrollIntoView({ block: 'center' }));
}

drawLogo();
updateHome();

// Dev server only: ?shot=<level>|book|levels|story opens a screen directly, for landing-page screenshots.
if (import.meta.env.DEV) {
  const shot = new URLSearchParams(location.search).get('shot');
  if (shot === 'book') {
    discover(PAGES.map((p) => p.id));
    go('book');
  } else if (shot === 'levels') {
    for (let i = 0; i < 64; i++) markDone(i);
    go('levels');
  } else if (shot === 'story') {
    startLevel(0);
  } else if (shot) {
    CHAPTERS.forEach((_, c) => markIntroShown(c));
    startLevel(Number(shot) - 1);
  }
}
