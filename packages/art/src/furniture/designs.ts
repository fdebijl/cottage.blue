import type { Footprint } from '@cottage/core';

import { hex, mix, ramp, type Colour } from '../colour.ts';
import type { Box } from '../depth.ts';
import { HALF_TILE_WIDTH } from '../iso.ts';
import { hash, valueNoise } from '../noise.ts';
import { INK, type Block, type SidePattern } from './solid.ts';

export interface Seat {
  /** Position in the unrotated piece, in tiles, and the height of the seat in px */
  x: number;
  y: number;
  z: number;
}

/** Light, base and dark tone of the part that players can recolour */
type Tones = readonly [light: Colour, base: Colour, dark: Colour];

/** A piece of furniture as it is before rotating, facing the positive `y` direction */
export interface FurnitureDesign {
  footprint: Footprint;
  height: number;
  /** Colours to choose from. The first is the default. */
  variants: Readonly<Record<string, Tones>>;
  blocks: (tones: Tones) => Block[];
  seats?: readonly Seat[];
  /** The space above the seats */
  occupied?: Box;
  /** Height of a top that can hold other items */
  surface?: number;
}

const DARK_WOOD = hex('#7a5538');
const BRASS = ramp('#e9cf8b', '#c79f55');
const LINEN = hex('#e0c795');
const GLOW = hex('#fff3d6');

const tones = (light: string, base: string, dark: string): Tones => [hex(light), hex(base), hex(dark)];

const block = (
  [x0, x1]: readonly [number, number],
  [y0, y1]: readonly [number, number],
  [z0, z1]: readonly [number, number],
  look: Omit<Block, keyof Box>
): Block => ({ x0, x1, y0, y1, z0, z1, ...look });

const legs = ([x0, x1]: readonly [number, number], [y0, y1]: readonly [number, number], height: number, size: number) =>
  [[x0, y0], [x1 - size, y0], [x0, y1 - size], [x1 - size, y1 - size]].map(([x, y]) =>
    block([x!, x! + size], [y!, y! + size], [0, height], { side: DARK_WOOD }));

/** Boards that run up and down, with a few long streaks */
const uprightWood = ([, base, dark]: Tones, seed: number): SidePattern => (a, z) =>
  (valueNoise(a / 1.7, z / 14, seed) > 0.7 ? mix(base, dark, 0.6) : base);

const wool = ([, base, dark]: Tones, seed: number): SidePattern => (a, z) =>
  (valueNoise(a / 5, z / 4, seed) > 0.66 ? mix(base, dark, 0.45) : base);

const sofa: FurnitureDesign = {
  footprint: { width: 2, depth: 1 },
  height: 42,
  variants: {
    russet: tones('#cf8462', '#b2634b', '#8f4a3c'),
    sage: tones('#b9c49c', '#93a07a', '#6f7d5a'),
    mustard: tones('#e6c478', '#cfa24f', '#a67c3a'),
    pond: tones('#a9bdb6', '#86a698', '#5f857c')
  },
  seats: [{ x: 0.62, y: 0.62, z: 18 }, { x: 1.38, y: 0.62, z: 18 }],
  occupied: { x0: 0.28, x1: 1.72, y0: 0.32, y1: 1, z0: 18, z1: 100 },
  blocks: (fabric) => {
    const [light, base, dark] = fabric;
    const seam = mix(dark, INK, 0.45);
    const back = wool(fabric, 3);
    const arm = wool(fabric, 5);

    const cushion = (x0: number, x1: number, seed: number): Block => block([x0, x1], [0.32, 0.94], [11, 18], {
      side: wool([light, mix(base, light, 0.4), base], seed),
      top: (x, y) => (valueNoise(x * 6, y * 6, seed) > 0.68 ? mix(light, base, 0.35) : light),
      round: 2
    });

    return [
      ...legs([0.1, 1.9], [0.12, 0.88], 5, 0.12),
      block([0.06, 1.94], [0.08, 0.92], [5, 11], { side: wool(fabric, 2) }),
      block([0.28, 1.72], [0.08, 0.32], [11, 42], {
        side: back,
        front: (a, z) => (Math.abs(a - 20) < 0.6 && z > 4 ? seam : back(a, z)),
        top: light,
        round: 3
      }),
      block([0.06, 0.28], [0.08, 0.92], [11, 28], { side: wool(fabric, 4), top: light, round: 3 }),
      block([1.72, 1.94], [0.08, 0.92], [11, 28], {
        side: arm,
        // Mended with a patch of linen
        right: (a, z) => {
          const isPatch = a > 7 && a < 15 && z > 4 && z < 12;
          const isStitch = (a < 8 || a > 14 || z < 5 || z > 11) && Math.floor(a + z) % 2 === 0;

          return isPatch ? (isStitch ? INK : LINEN) : arm(a, z);
        },
        top: light,
        round: 3
      }),
      cushion(0.28, 1, 6),
      cushion(1, 1.72, 7)
    ];
  }
};

const table: FurnitureDesign = {
  footprint: { width: 2, depth: 1 },
  height: 20,
  surface: 20,
  variants: {
    sage: tones('#c4cfae', '#93a07a', '#808e6b'),
    cream: tones('#f2e4c4', '#dcc8a2', '#c0a67f'),
    barn: tones('#c4785f', '#a85a45', '#8f4a3c')
  },
  blocks: ([light, base, dark]) => [
    ...legs([0.14, 1.86], [0.14, 0.86], 13, 0.14),
    block([0.12, 1.88], [0.12, 0.88], [13, 17], { side: dark }),
    block([0.04, 1.96], [0.06, 0.94], [17, 20], {
      side: base,
      top: (x, y) => {
        const plank = Math.floor((y - 0.06) / 0.22);

        if (plank > 0 && (y - 0.06) % 0.22 < 0.035) {
          return dark;
        }

        // A ring left by a mug
        if (Math.abs(Math.hypot(x - 0.52, y - 0.6) - 0.12) < 0.02) {
          return mix(light, dark, 0.55);
        }

        return valueNoise(x * 2.4, y * 16, 12 + plank) > 0.68 ? mix(light, base, 0.5) : light;
      }
    })
  ]
};

const MOTH_CUTOUT = ['x.....x', 'xx.x.xx', 'xxxxxxx', '.xxxxx.', '..x.x..'];

const lamp: FurnitureDesign = {
  footprint: { width: 1, depth: 1 },
  height: 29,
  variants: {
    cream: tones('#fff0c4', '#f3dda0', '#d9b46c'),
    rose: tones('#f6cdb8', '#e2a08c', '#bf7466')
  },
  blocks: ([light, base, dark]) => {
    const shade: SidePattern = (_, z) => (z < 2 || z >= 14 ? dark : z < 8 ? light : base);

    return [
      block([0.32, 0.68], [0.32, 0.68], [0, 3], { side: DARK_WOOD, round: 1 }),
      block([0.43, 0.57], [0.43, 0.57], [3, 13], { side: BRASS[1]!, top: BRASS[0]! }),
      block([0.22, 0.78], [0.22, 0.78], [13, 29], {
        side: shade,
        front: (a, z) => (MOTH_CUTOUT[10 - Math.floor(z)]?.[Math.floor(a) - 4] === 'x' ? DARK_WOOD : shade(a, z)),
        top: mix(light, GLOW, 0.5),
        round: 2
      })
    ];
  }
};

const BOOKS = ramp('#a85a45', '#93a07a', '#c79f55', '#6d9288', '#8f4a3c', '#dcc8a2', '#77854a');
const BOOK_WIDTH = 4.2;
const SHELF_HEIGHT = 23;

const bookshelf: FurnitureDesign = {
  footprint: { width: 2, depth: 1 },
  height: 76,
  variants: {
    oak: tones('#c9a06c', '#a57c52', '#7a5538'),
    sage: tones('#c4cfae', '#93a07a', '#6f7d5a'),
    barn: tones('#c4785f', '#a85a45', '#7f4034')
  },
  blocks: (paint) => {
    const [light, base, dark] = paint;
    const x: [number, number] = [0.08, 1.92];
    const width = (x[1] - x[0]) * HALF_TILE_WIDTH;
    const inside = mix(dark, INK, 0.55);

    const shelves: SidePattern = (a, z) => {
      const shelf = Math.floor((z - 4) / SHELF_HEIGHT);
      const height = z - 4 - shelf * SHELF_HEIGHT;

      if (a < 3 || a > width - 3 || z < 4 || z > 73) {
        return light;
      }

      if (height < 3) {
        return height < 1 ? INK : light;
      }

      const slot = Math.floor(a / BOOK_WIDTH);
      const top = 14 + hash(slot, shelf, 6) * 5;

      if (height > top || hash(slot, shelf, 5) > 0.86 || (shelf === 1 && slot > 8)) {
        return inside;
      }

      const cover = BOOKS[Math.floor(hash(slot, shelf, 7) * BOOKS.length)]!;

      if (a - slot * BOOK_WIDTH < 0.9) {
        return INK;
      }

      return Math.abs(height - top + 4) < 0.8 ? mix(cover, LINEN, 0.7) : cover;
    };

    return [
      block(x, [0.06, 0.58], [0, 76], {
        side: uprightWood(paint, 21),
        front: shelves,
        back: (a) => ([11, 24, 34, 45].includes(Math.floor(a)) ? dark : base),
        top: light
      })
    ];
  }
};

export const FURNITURE = { sofa, table, lamp, bookshelf } as const satisfies Record<string, FurnitureDesign>;

export type FurnitureName = keyof typeof FURNITURE;
