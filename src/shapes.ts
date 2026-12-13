// Cat shapes, shared by the level generator and the Kitty Book.

export const SHAPES: Record<string, number[][]> = {
  mono: [[0, 0]],
  bar2: [[0, 0], [1, 0]],
  bar3: [[0, 0], [1, 0], [2, 0]],
  L3: [[0, 0], [1, 0], [0, 1]],
  L4: [[0, 0], [0, 1], [0, 2], [1, 2]],
  T4: [[0, 0], [1, 0], [2, 0], [1, 1]],
  sq: [[0, 0], [1, 0], [0, 1], [1, 1]],
};

export function rotate(cells: number[][], r: number): number[][] {
  let c = cells.map(([x, y]) => [x, y]);
  for (let k = 0; k < r; k++) c = c.map(([x, y]) => [-y, x]);
  const mx = Math.min(...c.map((p) => p[0]));
  const my = Math.min(...c.map((p) => p[1]));
  return c.map(([x, y]) => [x - mx, y - my]);
}

const key = (cells: number[][]) =>
  cells
    .map(([x, y]) => x + ',' + y)
    .sort()
    .join(' ');

const LOOKUP = new Map<string, string>();
for (const [name, cells] of Object.entries(SHAPES)) {
  for (let r = 0; r < 4; r++) {
    LOOKUP.set(key(rotate(cells, r)), name);
    LOOKUP.set(key(rotate(cells.map(([x, y]) => [-x, y]), r)), name); // mirrored L counts as the same shape
  }
}

/** Names the shape of a piece from its flat [dx, dy, ...] cell list. */
export function shapeOf(flat: number[]): string | null {
  const cells: number[][] = [];
  for (let k = 0; k < flat.length; k += 2) cells.push([flat[k], flat[k + 1]]);
  return LOOKUP.get(key(rotate(cells, 0))) ?? null;
}
