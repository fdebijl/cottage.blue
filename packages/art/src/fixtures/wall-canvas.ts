import type { Wall } from '@cottage/core';

import { hex, mix, type Colour } from '../colour.ts';
import { IsoCanvas } from '../iso-canvas.ts';
import { HALF_TILE_HEIGHT, HALF_TILE_WIDTH } from '../iso.ts';
import { WALL_HEIGHT } from '../room/walls.ts';

export const INK = hex('#4b3429');

const SHADE = hex('#4b3040');
const MARGIN = 4;

/** Colours a point by the distance in px from the left edge as you look at the wall, and by its height in px */
export type FixturePaint = (fromLeft: number, z: number) => Colour;

/**
 * Draws something on a wall in the coordinates of someone who looks at it, so that nothing ends up mirrored. The left
 * wall is a little darker, except for the ink.
 */
export class WallCanvas {
  readonly image: IsoCanvas;
  readonly #wall: Wall;
  readonly #width: number;

  constructor(wall: Wall, width: number) {
    // Leaves space for whatever lies on the floor in front of the wall
    const reach = width + 1;

    this.image = new IsoCanvas(reach * HALF_TILE_WIDTH * 2, WALL_HEIGHT + reach * HALF_TILE_HEIGHT + MARGIN * 2, {
      x: reach * HALF_TILE_WIDTH,
      y: WALL_HEIGHT + MARGIN
    });
    this.#wall = wall;
    this.#width = width;
  }

  /** The area between two distances from the left edge and two heights, all in px. Transparent colours are skipped. */
  face(left: number, right: number, bottom: number, top: number, paint: FixturePaint): void {
    const [from, to] = [left / HALF_TILE_WIDTH, right / HALF_TILE_WIDTH];

    if (this.#wall === 'right') {
      this.image.leftFace(0, from, to, bottom, top, (x, z) => paint(x * HALF_TILE_WIDTH, z));

      return;
    }

    this.image.rightFace(0, this.#width - to, this.#width - from, bottom, top, (y, z) => {
      const colour = paint((this.#width - y) * HALF_TILE_WIDTH, z);

      return colour === INK || !colour ? colour : mix(colour, SHADE, 0.2);
    });
  }

  /** An area of the floor in front of the wall, in px from the left edge and in px from the wall */
  floor(left: number, right: number, near: number, far: number, paint: FixturePaint): void {
    const [from, to, y0, y1] = [left, right, near, far].map((length) => length / HALF_TILE_WIDTH) as [number, number, number, number];

    if (this.#wall === 'right') {
      this.image.top(from, to, y0, y1, 0, (x, y) => paint(x * HALF_TILE_WIDTH, y * HALF_TILE_WIDTH));
    } else {
      this.image.top(y0, y1, this.#width - to, this.#width - from, 0, (x, y) =>
        paint((this.#width - y) * HALF_TILE_WIDTH, x * HALF_TILE_WIDTH));
    }
  }
}
