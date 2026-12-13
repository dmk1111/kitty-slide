import { parseLevel, solve, type LevelSrc, type State } from './engine.ts';

interface Req {
  id: number;
  src: LevelSrc;
  state: State;
  limit: number;
}

self.onmessage = (e: MessageEvent<Req>) => {
  const { id, src, state, limit } = e.data;
  const L = parseLevel(src);
  const r = solve(L, state, limit);
  (self as unknown as Worker).postMessage({ id, status: r.status, move: r.moves[0] ?? null });
};
