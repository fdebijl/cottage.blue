import { describe, expect, it } from 'vitest';

import { centreOf, tileAt, walkAlong } from './walk.ts';

const path = [{ x: 1, y: 0 }, { x: 2, y: 1 }];

describe('walkAlong', () => {
  it('stops part of the way', () => {
    const step = walkAlong({ x: 0.5, y: 0.5 }, path, 0.25);

    expect(step.position).toEqual({ x: 0.75, y: 0.5 });
    expect(step.heading).toEqual({ x: 1, y: 0 });
    expect(step.path).toEqual(path);
  });

  it('carries the rest of the distance around a corner', () => {
    const step = walkAlong({ x: 0.5, y: 0.5 }, path, 1 + Math.SQRT2 / 2);

    expect(step.position.x).toBeCloseTo(2);
    expect(step.position.y).toBeCloseTo(1);
    expect(step.heading).toEqual({ x: 1, y: 1 });
    expect(step.path).toEqual([{ x: 2, y: 1 }]);
  });

  it('ends exactly on the last tile, however large the step', () => {
    expect(walkAlong({ x: 0.5, y: 0.5 }, path, 99)).toEqual({
      position: centreOf(path[1]!),
      path: [],
      heading: { x: 1, y: 1 }
    });
  });

  it.each([1e-8, 3e-7, 1e-3])('still knows where it is heading with %d tiles to go', (rest) => {
    expect(walkAlong({ x: 1.5 - rest, y: 0.5 }, [{ x: 1, y: 0 }], 1).heading).toEqual({ x: 1, y: 0 });
    expect(walkAlong({ x: 1.5 - rest, y: 0.5 + rest }, [{ x: 1, y: 0 }], 1).heading).toEqual({ x: 1, y: -1 });
  });

  it('stays put without a path', () => {
    expect(walkAlong({ x: 0.5, y: 0.5 }, [], 1)).toEqual({ position: { x: 0.5, y: 0.5 }, path: [], heading: null });
  });
});

describe('tileAt', () => {
  it('is the inverse of centreOf', () => {
    expect(tileAt(centreOf({ x: 7, y: 0 }))).toEqual({ x: 7, y: 0 });
  });
});
