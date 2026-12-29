import type { Tile } from './grid.ts';

/** A position on the floor in tiles, where the tile `{ x: 2, y: 3 }` runs from (2, 3) to (3, 4) */
export interface Position {
  x: number;
  y: number;
}

export const distanceBetween = (a: Position, b: Position): number => Math.hypot(a.x - b.x, a.y - b.y);

export const centreOf = ({ x, y }: Tile): Position => ({ x: x + 0.5, y: y + 0.5 });

/** Ignores how far apart two positions are, because the last bit of a step can be extremely short */
const stepTowards = (dx: number, dy: number, length: number): Tile => ({
  x: Math.abs(dx) > length / 100 ? Math.sign(dx) : 0,
  y: Math.abs(dy) > length / 100 ? Math.sign(dy) : 0
});

export const tileAt = ({ x, y }: Position): Tile => ({ x: Math.floor(x), y: Math.floor(y) });

export interface WalkStep {
  position: Position;
  /** What is left of the path */
  path: readonly Tile[];
  /** The last direction of travel, as a step on the grid, or null if there was nowhere to go */
  heading: Tile | null;
}

/** Moves along the centres of the tiles in a path, by a distance in tiles */
export const walkAlong = (from: Position, path: readonly Tile[], distance: number): WalkStep => {
  let position = from;
  let heading: Tile | null = null;
  let remaining = distance;
  let next = 0;

  while (next < path.length) {
    const target = centreOf(path[next]!);
    const dx = target.x - position.x;
    const dy = target.y - position.y;
    const length = Math.hypot(dx, dy);

    if (length > 1e-9) {
      heading = stepTowards(dx, dy, length);
    }

    if (length > remaining) {
      const share = remaining / length;

      return { position: { x: position.x + dx * share, y: position.y + dy * share }, path: path.slice(next), heading };
    }

    remaining -= length;
    position = target;
    next++;
  }

  return { position, path: [], heading };
};
