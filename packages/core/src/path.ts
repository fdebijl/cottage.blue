import { isInRoom, type RoomSize, type Tile } from './grid.ts';

const STEPS: readonly Tile[] = [
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
  { x: 0, y: -1 },
  { x: 1, y: 1 },
  { x: -1, y: 1 },
  { x: -1, y: -1 },
  { x: 1, y: -1 }
];

/**
 * Finds the shortest way from one tile to every other one, in straight and diagonal steps that never cut the corner of a
 * blocked tile. Returns a function that gives the path to a tile, or null if there is no way. A path leaves out `from`,
 * so it is empty if both tiles are the same.
 *
 * `from` may be blocked, so that a moth can always leave the tile it is on.
 */
export const explore = (
  size: RoomSize,
  from: Tile,
  isBlocked: (tile: Tile) => boolean
): ((to: Tile) => Tile[] | null) => {
  const isFree = (tile: Tile): boolean => isInRoom(size, tile) && !isBlocked(tile);

  if (!isInRoom(size, from)) {
    return () => null;
  }

  const keyOf = ({ x, y }: Tile): number => y * size.width + x;
  const visited = new Map([[keyOf(from), { tile: from, cost: 0, previous: null as Tile | null }]]);
  const open = new Map([[keyOf(from), from]]);

  while (open.size) {
    const tile = [...open.values()].reduce((best, candidate) =>
      (visited.get(keyOf(candidate))!.cost < visited.get(keyOf(best))!.cost ? candidate : best));

    open.delete(keyOf(tile));

    for (const { x, y } of STEPS) {
      const next = { x: tile.x + x, y: tile.y + y };
      const isDiagonal = x !== 0 && y !== 0;

      if (
        !isFree(next)
        || (isDiagonal && !(isFree({ x: tile.x + x, y: tile.y }) && isFree({ x: tile.x, y: tile.y + y })))
      ) {
        continue;
      }

      const cost = visited.get(keyOf(tile))!.cost + (isDiagonal ? Math.SQRT2 : 1);
      const known = visited.get(keyOf(next));

      if (!known || cost < known.cost - 1e-9) {
        visited.set(keyOf(next), { tile: next, cost, previous: tile });
        open.set(keyOf(next), next);
      }
    }
  }

  return (to) => {
    if (!isInRoom(size, to) || !visited.has(keyOf(to))) {
      return null;
    }

    const path: Tile[] = [];

    for (let step: Tile | null = to; step && keyOf(step) !== keyOf(from); step = visited.get(keyOf(step))!.previous) {
      path.unshift({ x: step.x, y: step.y });
    }

    return path;
  };
};

/** Finds the shortest way between two tiles. See `explore`. */
export const findPath = (
  size: RoomSize,
  from: Tile,
  to: Tile,
  isBlocked: (tile: Tile) => boolean
): Tile[] | null => explore(size, from, isBlocked)(to);
