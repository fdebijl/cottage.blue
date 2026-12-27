import { describe, expect, it } from 'vitest';

import { DEFAULT_ROOM_SIZE, isInRoom } from './grid.ts';

describe('isInRoom', () => {
  it.each([
    { x: 0, y: 0 },
    { x: 7, y: 7 }
  ])('accepts the corner tile $x,$y', (tile) => {
    expect(isInRoom(DEFAULT_ROOM_SIZE, tile)).toBe(true);
  });

  it.each([
    { x: 8, y: 0 },
    { x: 0, y: 8 },
    { x: -1, y: 0 },
    { x: 0.5, y: 0 },
    { x: Number.NaN, y: 0 }
  ])('rejects $x,$y', (tile) => {
    expect(isInRoom(DEFAULT_ROOM_SIZE, tile)).toBe(false);
  });

  it('respects rooms that are not square', () => {
    const size = { width: 10, depth: 4 };

    expect(isInRoom(size, { x: 9, y: 3 })).toBe(true);
    expect(isInRoom(size, { x: 3, y: 9 })).toBe(false);
  });
});
