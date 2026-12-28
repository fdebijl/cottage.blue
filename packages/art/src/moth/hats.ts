import { hex, mix, ramp } from '../colour.ts';
import type { PixelBuffer } from '../pixel-buffer.ts';

/** Where the head is in the sprite, so that one hat can be drawn to fit every body and direction */
export interface HeadFit {
  x: number;
  y: number;
  rx: number;
  ry: number;
  /** Angle the head faces, in radians: 0 is towards the viewer, a quarter turn is to the right of the screen */
  facing: number;
}

type HatPainter = (layer: PixelBuffer, head: HeadFit) => void;

const CAP = ramp('#d9694a', '#bd4938', '#94352f');
const SPOT = hex('#f7ecd2');
const GILLS = ramp('#f3e6c8', '#dcc8a2');
const PLUM = hex('#4b3040');

/** Angle around the head, height above the brim and size, all in radians. Uneven, so that every direction differs. */
const SPOTS = [
  [0.1, 0.62, 0.3],
  [1.15, 0.5, 0.24],
  [2.2, 0.72, 0.28],
  [3.3, 0.45, 0.26],
  [4.4, 0.7, 0.22],
  [5.35, 0.42, 0.25],
  [2.6, 1.45, 0.24]
] as const;

/** Height of the cap relative to its radius */
const CAP_HEIGHT = 0.9;

const toadstool: HatPainter = (layer, { x, y, rx, ry, facing }) => {
  const radius = rx * 0.7;
  const brim = y - ry * 0.86;
  const spots = SPOTS.map(([angle, height, size]) => ({
    x: Math.sin(angle + facing) * Math.cos(height),
    up: Math.sin(height),
    near: Math.cos(angle + facing) * Math.cos(height),
    reach: Math.cos(size)
  }));

  for (let py = Math.floor(brim - radius); py <= brim + radius; py++) {
    for (let px = Math.ceil(x - radius); px <= x + radius; px++) {
      const nx = (px - x) / radius;
      const ny = (py - brim) / radius / (py < brim ? CAP_HEIGHT : 1);
      const depth = 1 - nx * nx - ny * ny;

      if (depth < 0) {
        continue;
      }

      // The camera looks down at 30 degrees
      const nz = Math.sqrt(depth);
      const up = -ny * 0.866 + nz * 0.5;
      const near = ny * 0.5 + nz * 0.866;

      if (up < 0) {
        continue;
      }

      if (up < 0.13) {
        layer.set(px, py, GILLS[nx > 0.25 ? 1 : 0]!);
        continue;
      }

      const light = -0.5 * nx - 0.65 * ny + 0.57 * nz;
      const tone = light > 0.62 ? 0 : light > 0.1 ? 1 : 2;
      const isSpot = spots.some((spot) => spot.x * nx + spot.up * up + spot.near * near > spot.reach);

      layer.set(px, py, isSpot ? mix(SPOT, PLUM, tone * 0.1) : CAP[tone]!);
    }
  }
};

export const HATS = { toadstool } as const satisfies Record<string, HatPainter>;

export type HatName = keyof typeof HATS;

export const drawHat = (name: HatName, layer: PixelBuffer, head: HeadFit): void => HATS[name](layer, head);
