/** The space something takes up in the room, with `x` and `y` in tiles and `z` in pixels */
export interface Box {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  z0: number;
  z1: number;
}

/** Forgives rounding errors where two boxes touch */
const TOLERANCE = 1e-6;

const isBefore = (aEnd: number, bStart: number): boolean => aEnd <= bStart + TOLERANCE;

/**
 * Whether `a` has to be drawn before `b` because `b` can cover it.
 *
 * The viewer looks from high `x`, `y` and `z`, so whatever ends before the other starts on any axis is behind it. If the
 * axes disagree, no line of sight passes through both boxes and the order does not matter.
 */
export const isBehind = (a: Box, b: Box): boolean => {
  const aIsFirst = isBefore(a.x1, b.x0) || isBefore(a.y1, b.y0) || isBefore(a.z1, b.z0);
  const bIsFirst = isBefore(b.x1, a.x0) || isBefore(b.y1, a.y0) || isBefore(b.z1, a.z0);

  return aIsFirst && !bIsFirst;
};

const depthOf = ({ x0, x1, y0, y1 }: Box): number => x0 + x1 + y0 + y1;

/**
 * Sorts boxes from back to front.
 *
 * Comparing `x + y` alone fails for anything longer than a tile, and comparing boxes in pairs is not a consistent order
 * for a normal sort. So this repeatedly takes the box that is furthest back out of those with nothing left behind them.
 * That order always exists for boxes that stand on the same floor without overlapping. Boxes that do overlap, which only
 * happens in invalid rooms, end up in some stable order instead of breaking the rest.
 */
export const paintOrder = <T>(items: readonly T[], boxOf: (item: T) => Box): T[] => {
  const nodes = items.map((item, index) => ({ item, index, box: boxOf(item), waitingFor: 0, covers: [] as number[] }));

  for (const node of nodes) {
    for (const other of nodes) {
      if (node !== other && isBehind(node.box, other.box)) {
        node.covers.push(other.index);
        other.waitingFor++;
      }
    }
  }

  const remaining = nodes.toSorted((a, b) => depthOf(a.box) - depthOf(b.box) || a.index - b.index);
  const ordered: T[] = [];

  while (remaining.length) {
    const free = remaining.findIndex(({ waitingFor }) => waitingFor === 0);
    const next = remaining.splice(Math.max(0, free), 1)[0]!;

    ordered.push(next.item);

    for (const index of next.covers) {
      nodes[index]!.waitingFor--;
    }
  }

  return ordered;
};
