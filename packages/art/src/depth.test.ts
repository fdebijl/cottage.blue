import { describe, expect, it } from 'vitest';

import { isBehind, paintOrder, type Box } from './depth.ts';
import { hash } from './noise.ts';

const box = (x0: number, y0: number, width: number, depth: number, z0 = 0, z1 = 40): Box =>
  ({ x0, x1: x0 + width, y0, y1: y0 + depth, z0, z1 });

const point = (x: number, y: number): Box => box(x, y, 0, 0);

const order = (boxes: Record<string, Box>): string => paintOrder(Object.keys(boxes), (name) => boxes[name]!).join(' ');

/** Fills a floor with non-overlapping furniture, and puts moths on some of the free tiles */
const furnish = (size: number, seed: number): Box[] => {
  const taken = new Set<string>();
  const boxes: Box[] = [];

  for (let attempt = 0; attempt < size * size; attempt++) {
    const random = (salt: number): number => hash(attempt, salt, seed);
    const width = 1 + Math.floor(random(1) * 3);
    const depth = 1 + Math.floor(random(2) * 3);
    const x = Math.floor(random(3) * (size - width + 1));
    const y = Math.floor(random(4) * (size - depth + 1));
    const tiles = Array.from({ length: width * depth }, (_, i) => `${x + (i % width)},${y + Math.floor(i / width)}`);

    if (tiles.every((tile) => !taken.has(tile))) {
      tiles.forEach((tile) => taken.add(tile));
      boxes.push(width * depth === 1 && random(5) > 0.5 ? point(x + random(6), y + random(7)) : box(x, y, width, depth));
    }
  }

  return boxes;
};

describe('paintOrder', () => {
  it('sorts a moth against a long sofa, where comparing x + y would fail', () => {
    // The moth stands behind the far end of the sofa, but has a higher x + y than its middle
    const sofa = box(0, 1, 4, 1);
    const moth = point(3.5, 0.9);

    expect(moth.x0 + moth.y0).toBeGreaterThan(sofa.x0 + 2 + sofa.y0 + 0.5);
    expect(order({ sofa, moth })).toBe('moth sofa');
    expect(order({ sofa, moth: point(0.2, 2.2) })).toBe('sofa moth');
  });

  it('sorts by height within the same footprint', () => {
    expect(order({ lamp: box(0, 0, 1, 1, 20, 50), table: box(0, 0, 2, 1, 0, 20) })).toBe('table lamp');
  });

  it('puts whatever is lower on the screen last if neither can cover the other', () => {
    expect(order({ near: point(4, 3), far: point(2, 4) })).toBe('far near');
  });

  it('never draws something over what is in front of it', () => {
    for (let seed = 0; seed < 300; seed++) {
      const sorted = paintOrder(furnish(8, seed), (item) => item);

      sorted.forEach((item, index) => {
        const wrong = sorted.slice(index + 1).find((later) => isBehind(later, item));

        expect(wrong, `seed ${seed}`).toBeUndefined();
      });
    }
  });

  it('keeps everything when boxes overlap', () => {
    const boxes = [box(0, 0, 2, 2), box(1, 1, 2, 2), box(0, 1, 3, 1), point(1.5, 1.5)];

    expect(paintOrder(boxes, (item) => item).toSorted()).toHaveLength(boxes.length);
    expect(new Set(paintOrder(boxes, (item) => item))).toEqual(new Set(boxes));
  });
});
