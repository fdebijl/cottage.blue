/** Half of a floor tile, which is a diamond of 56 × 28 px */
export const HALF_TILE_WIDTH = 28;
export const HALF_TILE_HEIGHT = 14;

export interface ScreenPoint {
  x: number;
  y: number;
}

/**
 * Projects a position in the room to native pixels, relative to the back corner of the floor.
 * `x` runs down-right and `y` runs down-left, both in tiles. `z` is the height in pixels.
 */
export const project = (x: number, y: number, z = 0): ScreenPoint => ({
  x: (x - y) * HALF_TILE_WIDTH,
  y: (x + y) * HALF_TILE_HEIGHT - z
});

/** The inverse of `project`, for a point that is known to be at height `z` */
export const unproject = (point: ScreenPoint, z = 0): { x: number; y: number } => {
  const across = point.x / HALF_TILE_WIDTH;
  const down = (point.y + z) / HALF_TILE_HEIGHT;

  // Adding zero turns -0 into 0
  return { x: (down + across) / 2 + 0, y: (down - across) / 2 + 0 };
};
