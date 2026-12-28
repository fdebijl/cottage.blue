import { describe, expect, it } from 'vitest';

import { project, unproject } from './iso.ts';

describe('projection', () => {
  it('draws a tile as a diamond of 56 × 28 px', () => {
    expect(project(0, 0)).toEqual({ x: 0, y: 0 });
    expect(project(1, 0)).toEqual({ x: 28, y: 14 });
    expect(project(0, 1)).toEqual({ x: -28, y: 14 });
    expect(project(1, 1)).toEqual({ x: 0, y: 28 });
  });

  it('moves up the screen with height', () => {
    expect(project(2, 1, 34)).toEqual({ x: 28, y: 8 });
  });

  it.each([
    [0, 0, 0],
    [3.25, 7.5, 0],
    [-1, 8, 0],
    [2.5, 0.75, 21]
  ])('finds %d,%d at height %d back', (x, y, z) => {
    const found = unproject(project(x, y, z), z);

    expect(found.x).toBeCloseTo(x);
    expect(found.y).toBeCloseTo(y);
  });
});
