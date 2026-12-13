import { Sound } from './audio.ts';
import { Game } from './game.ts';
import { CHAPTERS, CHAPTER_START, LEVELS } from './levels/index.ts';
import { isDone, isOpen, markDone, nextLevel } from './progress.ts';
import { drawCat, drawHole } from './render.ts';
import { AXIS_ANY, type Piece } from './engine.ts';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const sound = new Sound();
const total = LEVELS.length;
let current = 0;
let stuck = false;
let idleTimer = 0;

const bubble = $('bubble');
const undoBtn = $<HTMLButtonElement>('undo');
const hintBtn = $<HTMLButtonElement>('hint');

const game = new Game($<HTMLCanvasElement>('board'), sound, {
  onWin() {
    markDone(current);
    const praise = ['Well done!', 'Purrfect!', 'Great job!', 'You did it!', 'Super!', 'Hooray!'];
    $('win-text').textContent = praise[Math.floor(Math.random() * praise.length)];
    $('win').hidden = false;
    bubble.hidden = true;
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

type ScreenName = 'home' | 'levels' | 'game';

function show(name: ScreenName) {
  for (const el of document.querySelectorAll('.screen')) el.classList.toggle('active', el.id === name);
  if (name === 'game') game.start();
  else {
    game.stop();
    clearTimeout(idleTimer);
  }
  if (name === 'levels') buildLevelList();
  if (name === 'home') updateHome();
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
  go('game');
  game.load(entry.src, !!entry.tutorial);
  showBubble();
  armIdle();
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
  const mk = (color: number, cells: number[]): Piece => ({ color, cells, x: 0, y: 0, lock: false, sleep: 0, axis: AXIS_ANY });
  const look = { look: -1, blink: false, asleep: 0, locked: false, happy: true, t: 0, idle: 0, idleT: 0 };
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
    sec.append(h, grid);
    list.appendChild(sec);
  });
  const target = currentBtn as HTMLElement | null;
  if (target) requestAnimationFrame(() => target.scrollIntoView({ block: 'center' }));
}

drawLogo();
updateHome();
