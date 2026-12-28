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
 * Finds the shortest way between two tiles, in straight and diagonal steps that never cut the corner of a blocked
 * tile. The path leaves out `from`, so it is empty if both tiles are the same. Returns null if there is no way.
 *
 * `from` may be blocked, so that a moth can always leave the tile it is on.
 */
export const findPath = (
  size: RoomSize,
  from: Tile,
  to: Tile,
  isBlocked: (tile: Tile) => boolean
): Tile[] | null => {
  const isFree = (tile: Tile): boolean => isInRoom(size, tile) && !isBlocked(tile);

  if (!isInRoom(size, from) || !isInRoom(size, to)) {
    return null;
  }

  const keyOf = ({ x, y }: Tile): number => y * size.width + x;
  const visited = new Map([[keyOf(from), { tile: from, cost: 0, previous: null as Tile | null }]]);
  const open = new Map([[keyOf(from), from]]);

  while (open.size) {
    const tile = [...open.values()].reduce((best, candidate) =>
      (visited.get(keyOf(candidate))!.cost < visited.get(keyOf(best))!.cost ? candidate : best));

    if (keyOf(tile) === keyOf(to)) {
      const path: Tile[] = [];

      for (let step: Tile | null = tile; step && keyOf(step) !== keyOf(from); step = visited.get(keyOf(step))!.previous) {
        path.unshift(step);
      }

      return path;
    }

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

  return null;
};
