import { TUTORIALS } from '../src/levels/tutorials.ts';
import { parseLevel, initialState, solve, step, isWon, type Dir } from '../src/engine.ts';
import { readFileSync, existsSync } from 'node:fs';

let fails = 0;
const check = (cond: boolean, msg: string) => { if (!cond) { fails++; console.log('FAIL', msg); } };
const D = ['up', 'right', 'down', 'left'];

for (const t of Object.values(TUTORIALS)) {
  const L = parseLevel(t.level);
  const r = solve(L, initialState(L));
  check(r.status === 'solved', `tutorial ${t.id} solvable`);
  console.log(`tutorial ${t.id.padEnd(7)} ${r.moves.length} moves: ${r.moves.map((m) => `${m.i}${D[m.d][0]}`).join(' ')}`);
  let s = initialState(L);
  for (const m of r.moves) { const x = step(L, s, m.i, m.d as Dir); check(!!x, `${t.id} replay`); s = x!.s; }
  check(isWon(L, s), `${t.id} replay wins`);
}

// Rule checks
{
  const L = parseLevel({ m: ['B.R.2', '..1..'], p: { '1': 'r', '2': 'b' } });
  let s = initialState(L);
  const r1 = step(L, s, 1, 3)!; check(r1.s.x[1] === 3 && !r1.fell, 'other-colour open hole blocks');
  const r2 = step(L, s, 0, 0)!; check(r2.fell, 'own hole catches'); s = r2.s;
  const r3 = step(L, s, 1, 3)!; check(r3.fell && r3.dist === 4, 'closed hole is floor');
}
{
  const L = parseLevel({ m: ['R.1k', '2..B'], p: { '1': 'r lock', '2': 'b h' } });
  const s = initialState(L);
  check(step(L, s, 0, 3) === null, 'locked cat cannot move');
  check(step(L, s, 1, 0) === null, 'stripy h cannot go up');
}

if (existsSync(new URL('../src/levels/generated.json', import.meta.url))) {
  const g = JSON.parse(readFileSync(new URL('../src/levels/generated.json', import.meta.url), 'utf8'));
  let n = 0;
  for (const ch of g.chapters) for (const src of ch) {
    const L = parseLevel(src);
    check(solve(L, initialState(L), 150000).status === 'solved', `generated level ${n}`);
    n++;
  }
  console.log(`checked ${n} generated levels`);
}
console.log(fails ? `${fails} FAILURES` : 'all ok');
process.exit(fails ? 1 : 0);
