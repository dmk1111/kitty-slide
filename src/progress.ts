const KEY = 'ks-progress-v1';

interface Saved {
  done: number[];
}

const saved: Saved = (() => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || '') as Saved;
    if (Array.isArray(s.done)) return s;
  } catch {
    /* first run */
  }
  return { done: [] };
})();

const done = new Set(saved.done);

export function isDone(i: number): boolean {
  return done.has(i);
}

export function markDone(i: number) {
  done.add(i);
  localStorage.setItem(KEY, JSON.stringify({ done: [...done] }));
}

/** First level not finished yet; every level up to it is open. */
export function nextLevel(total: number): number {
  for (let i = 0; i < total; i++) if (!done.has(i)) return i;
  return total - 1;
}

export function isOpen(i: number, total: number): boolean {
  return i <= nextLevel(total) || done.has(i);
}
