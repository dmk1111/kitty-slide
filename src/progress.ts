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

// ---------- Kitty Book pages and one-time story cards ----------

const BOOK_KEY = 'ks-book-v1';

interface BookSave {
  found: string[];
  seen: number; // how many pages the player had found the last time they opened the book
  intro: number[]; // chapters whose story card was shown
}

const book: BookSave = (() => {
  try {
    const b = JSON.parse(localStorage.getItem(BOOK_KEY) || '') as BookSave;
    if (Array.isArray(b.found)) return { found: b.found, seen: b.seen || 0, intro: b.intro || [] };
  } catch {
    /* first run */
  }
  return { found: [], seen: 0, intro: [] };
})();

const found = new Set(book.found);

function saveBook() {
  book.found = [...found];
  localStorage.setItem(BOOK_KEY, JSON.stringify(book));
}

export function isFound(id: string): boolean {
  return found.has(id);
}

/** Records pages; returns the ones that are new. */
export function discover(ids: string[]): string[] {
  const fresh = ids.filter((id) => !found.has(id));
  for (const id of fresh) found.add(id);
  if (fresh.length) saveBook();
  return fresh;
}

export function foundCount(): number {
  return found.size;
}

export function hasUnseenPages(): boolean {
  return found.size > book.seen;
}

export function markBookSeen() {
  book.seen = found.size;
  saveBook();
}

export function introShown(chapter: number): boolean {
  return book.intro.includes(chapter);
}

export function markIntroShown(chapter: number) {
  if (!book.intro.includes(chapter)) book.intro.push(chapter);
  saveBook();
}
