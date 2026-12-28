import type { FixtureKind } from '@cottage/core';

import { hex, mix, ramp, TRANSPARENT, type Colour } from '../colour.ts';
import { HALF_TILE_WIDTH } from '../iso.ts';
import { hash, valueNoise } from '../noise.ts';
import { INK, type FixturePaint, type WallCanvas } from './wall-canvas.ts';

/** Light, base and dark tone of the part that players can recolour */
type Tones = readonly [light: Colour, base: Colour, dark: Colour];

/** The glass of a window, for the sunlight that falls through it. In tiles from the left edge of the window. */
export interface WindowGlass {
  from: number;
  to: number;
  /** Bars that cast a shadow */
  mullions: readonly number[];
  isRound: boolean;
}

/** Something on a wall. It covers whole tiles, and may be drawn smaller. */
export interface FixtureDesign {
  kind: FixtureKind;
  /** The number of tiles it covers along the wall */
  width: number;
  /** Colours to choose from. The first is the default. */
  variants: Readonly<Record<string, Tones>>;
  draw: (canvas: WallCanvas, tones: Tones) => void;
  /** Only for windows */
  glass?: WindowGlass;
}

const tones = (light: string, base: string, dark: string): Tones => [hex(light), hex(base), hex(dark)];

const WOOD = {
  oak: tones('#c49b69', '#b98f5f', '#a57c50'),
  cream: tones('#f6e9cb', '#e8d8b4', '#cfba92'),
  sage: tones('#b9c49c', '#99a680', '#808e6b'),
  barn: tones('#c67c64', '#b2634b', '#964f40')
};

const BRASS = ramp('#e9cf8b', '#c79f55');
const IRON = ramp('#a9a294', '#5f5a57');
const LEAD = hex('#5d5348');
const HILLS = ramp('#a9b27a', '#97a36c');
const SKY = ramp('#f8edc6', '#d9dfc0', '#c5d3bd');

/** The frame around the glass, and how far the glass stays away from the timbers beside the window */
const FRAME = 4.5;
const GLASS_INSET = 10;
const WINDOW_BOTTOM = 42;
const WINDOW_TOP = 84;

const wood = ([, base, dark]: Tones): FixturePaint => (a, z) => (valueNoise(a / 3, z / 3, 4) > 0.6 ? base : dark);

/** Diamond-shaped panes in lead, with a hill outside. Counts from the lower left corner of the glass. */
const leadedGlass = (x: number, y: number, seed: number): Colour => {
  const pane = 9;
  const up = x * 1.25 + y;
  const down = x * 1.25 - y;
  const isLead = (value: number): boolean => ((value % pane) + pane) % pane < 1.1;

  if (isLead(up) || isLead(down)) {
    return LEAD;
  }

  const glint = hash(Math.floor(up / pane), Math.floor(down / pane + 20), seed);

  if (y < 12 + Math.sin(x / 7) * 3) {
    return HILLS[glint > 0.5 ? 0 : 1]!;
  }

  return SKY[glint > 0.8 ? 0 : glint > 0.4 ? 1 : 2]!;
};

const createWindow = (width: number, lights: number): FixtureDesign => {
  const left = GLASS_INSET;
  const right = width * HALF_TILE_WIDTH - GLASS_INSET;
  const mullions = Array.from({ length: lights - 1 }, (_, index) => left + ((right - left) * (index + 1)) / lights);

  return {
    kind: 'window',
    width,
    variants: WOOD,
    glass: {
      from: left / HALF_TILE_WIDTH,
      to: right / HALF_TILE_WIDTH,
      mullions: mullions.map((x) => x / HALF_TILE_WIDTH),
      isRound: false
    },
    draw: (canvas, paint) => {
      const [light, base] = paint;
      const frame = wood(paint);

      canvas.face(left - FRAME, right + FRAME, WINDOW_BOTTOM - 5, WINDOW_TOP + 5, (a, z) => {
        const fromEdge = Math.min(a - left + FRAME, right + FRAME - a, z - WINDOW_BOTTOM + 5, WINDOW_TOP + 5 - z);

        return fromEdge < 1 ? INK : frame(a, z);
      });

      canvas.face(left, right, WINDOW_BOTTOM, WINDOW_TOP, (a, z) => {
        const fromEdge = Math.min(a - left, right - a, z - WINDOW_BOTTOM, WINDOW_TOP - z);
        const fromMullion = Math.min(...mullions.map((x) => Math.abs(a - x)));

        if (fromEdge < 1 || (fromMullion < 1.6 && fromMullion > 1)) {
          return INK;
        }

        return fromMullion <= 1 ? base : leadedGlass(a - left, z - WINDOW_BOTTOM, width);
      });

      // The sill
      canvas.face(left - FRAME - 2, right + FRAME + 2, WINDOW_BOTTOM - 10, WINDOW_BOTTOM - 5, (a, z) => {
        const fromEdge = Math.min(a - left + FRAME + 2, right + FRAME + 2 - a, z - WINDOW_BOTTOM + 10, WINDOW_BOTTOM - 5 - z);

        return fromEdge < 1 ? INK : light;
      });
    }
  };
};

const ROUND = { x: HALF_TILE_WIDTH, z: 65, radius: 19 };

const roundWindow: FixtureDesign = {
  kind: 'window',
  width: 2,
  variants: WOOD,
  glass: {
    from: (ROUND.x - ROUND.radius) / HALF_TILE_WIDTH,
    to: (ROUND.x + ROUND.radius) / HALF_TILE_WIDTH,
    mullions: [1],
    isRound: true
  },
  draw: (canvas, paint) => {
    const [, base] = paint;
    const frame = wood(paint);
    const reach = ROUND.radius + FRAME + 1;

    canvas.face(ROUND.x - reach, ROUND.x + reach, ROUND.z - reach, ROUND.z + reach, (a, z) => {
      const [dx, dz] = [a - ROUND.x, z - ROUND.z];
      const distance = Math.hypot(dx, dz) - ROUND.radius;

      if (distance > FRAME) {
        return TRANSPARENT;
      }

      if (distance > FRAME - 1.1 || (distance > -1 && distance < 0.2)) {
        return INK;
      }

      if (distance > 0) {
        return frame(a, z);
      }

      const fromBar = Math.min(Math.abs(dx), Math.abs(dz));

      return fromBar < 1.6 ? (fromBar > 1 ? INK : base) : leadedGlass(dx + ROUND.radius, dz + ROUND.radius, 3);
    });
  }
};

const DOOR_TOP = 86;
const DOOR_RADIUS = 16;
const ARCH = 4.6;
const STONE = ramp('#c9bda2', '#b9ac92', '#d6cbb0');

const door: FixtureDesign = {
  kind: 'door',
  width: 2,
  variants: {
    barn: tones('#b2634b', '#a85a45', '#8f4a3c'),
    oak: tones('#b98f5f', '#a57c50', '#8a6440'),
    sage: tones('#a3b088', '#8b9873', '#717f5d'),
    dusk: tones('#8ea59f', '#76908b', '#5f7874')
  },
  draw: (canvas, [light, base, dark]) => {
    const middle = HALF_TILE_WIDTH;
    const left = middle - DOOR_RADIUS;
    const boards = [base, light, mix(base, dark, 0.35)];

    const isInArch = (a: number, z: number, grow: number): boolean =>
      Math.abs(a - middle) < DOOR_RADIUS + grow
      && (z < DOOR_TOP - DOOR_RADIUS || Math.hypot(a - middle, z - DOOR_TOP + DOOR_RADIUS) < DOOR_RADIUS + grow);

    const leaf: FixturePaint = (a, z) => {
      const x = a - left;
      const board = Math.floor(x / 5.4);

      if (!isInArch(a, z, -1) || z < 1) {
        return INK;
      }

      for (const hinge of [20, 64]) {
        if (z > hinge && z < hinge + 5 && x < DOOR_RADIUS * 1.55) {
          const isEdge = z < hinge + 1 || z > hinge + 4 || x > DOOR_RADIUS * 1.55 - 1;

          return isEdge ? INK : IRON[x % 7 < 1.6 ? 0 : 1]!;
        }
      }

      if (Math.hypot(a - middle - DOOR_RADIUS + 5.6, z - 42) < 2.6) {
        const fromKnob = Math.hypot(a - middle - DOOR_RADIUS + 6.2, z - 42.6);

        return fromKnob < 0.9 ? BRASS[0]! : fromKnob < 1.6 ? BRASS[1]! : INK;
      }

      if (x - board * 5.4 < 1) {
        return mix(dark, INK, 0.75);
      }

      return valueNoise(x, z / 11, board) > 0.68 ? dark : boards[board % boards.length]!;
    };

    const stones: FixturePaint = (a, z) => {
      if (!isInArch(a, z, ARCH - 1)) {
        return INK;
      }

      const isStraight = z < DOOR_TOP - DOOR_RADIUS;
      const turns = Math.atan2(z - DOOR_TOP + DOOR_RADIUS, a - middle) * 4;
      const stone = isStraight ? Math.floor(z / 9) * 2 : Math.floor(turns);
      const isJoint = isStraight ? z % 9 < 1 : (turns + 20) % 1 < 0.12;

      return isJoint ? INK : STONE[Math.floor(hash(stone, 3) * STONE.length)]!;
    };

    canvas.face(left - ARCH, middle + DOOR_RADIUS + ARCH, 0, DOOR_TOP + ARCH, (a, z) =>
      (isInArch(a, z, 0) ? leaf(a, z) : isInArch(a, z, ARCH) ? stones(a, z) : TRANSPARENT));

    // The mat, on the tiles that have to stay free
    const mat = { left: left - 2, right: middle + DOOR_RADIUS + 2, near: 3, far: 21 };

    canvas.floor(mat.left, mat.right, mat.near, mat.far, (a, out) => {
      const fromEdge = Math.min(a - mat.left, mat.right - a, out - mat.near, mat.far - out);

      return fromEdge < 1.1 ? INK : hex(Math.floor(a / 3.1) % 2 ? '#b9975f' : '#a5834f');
    });
  }
};

/** Draws a frame, and calls `paint` for the picture in it */
const hangPicture = (
  canvas: WallCanvas,
  [light, base, dark]: Tones,
  { left, right, bottom, top }: Record<'left' | 'right' | 'bottom' | 'top', number>,
  paint: FixturePaint
): void => canvas.face(left, right, bottom, top, (a, z) => {
  const fromEdge = Math.min(a - left, right - a, z - bottom, top - z);

  if (fromEdge < 1 || (fromEdge >= 3 && fromEdge < 4)) {
    return INK;
  }

  // Light from the upper left falls on the top and the left of the frame
  return fromEdge < 3 ? (Math.min(a - left, top - z) < 3 ? light : mix(base, dark, 0.5)) : paint(a - left - 4, z - bottom - 4);
});

const LAMP = [
  '..ooooo..',
  '..lyyyo..',
  '..lyyyo..',
  '.llyyyyo.',
  '.llyyyyo.',
  '.llyyyyo.',
  'lllyyyyyo',
  'ooooooooo',
  '....b....',
  '....b....',
  '....b....',
  '..bbbbb..'
];

const LAMP_COLOURS: Readonly<Record<string, Colour>> = {
  l: hex('#fff3d6'),
  y: hex('#f3dda0'),
  o: hex('#d9b46c'),
  b: hex('#7a5538')
};

/** What a moth hangs above its bed */
const portrait: FixtureDesign = {
  kind: 'hanging',
  width: 1,
  variants: { oak: WOOD.oak, barn: WOOD.barn, sage: WOOD.sage },
  draw: (canvas, paint) => {
    const area = { left: 4, right: 25, bottom: 52, top: 80 };

    hangPicture(canvas, paint, area, (x, y) => {
      const row = 15 - Math.floor(y);
      const pixel = LAMP[row]?.[Math.floor(x) - 2];

      if (pixel && pixel !== '.') {
        return LAMP_COLOURS[pixel]!;
      }

      if (y < 5) {
        return hex(y >= 4 ? '#5f4230' : '#8f6743');
      }

      // A halo, in flat steps
      const glow = Math.hypot(x - 6.5, y - 12);

      return hex(glow < 7 ? '#8d7f79' : glow < 9.5 ? '#6f6470' : '#584f63');
    });
  }
};

const landscape: FixtureDesign = {
  kind: 'hanging',
  width: 2,
  variants: { oak: WOOD.oak, barn: WOOD.barn, sage: WOOD.sage },
  draw: (canvas, paint) => {
    const area = { left: 8, right: 48, bottom: 51, top: 80 };

    hangPicture(canvas, paint, area, (x, y) => {
      const far = 11 + Math.sin(x / 6) * 2.4;
      const near = 6 + Math.sin(x / 8 + 2.4) * 2.6;

      if (Math.hypot(x - 23, y - 15) < 3.6) {
        return hex('#f3dda0');
      }

      if (Math.hypot(x - 7, (y - 12) * 0.9) < 3.4) {
        return hex(x < 7 ? '#d98c3f' : '#bd6a35');
      }

      if (Math.abs(x - 7) < 0.8 && y > 4 && y < 10) {
        return hex('#7a5538');
      }

      if (y < near) {
        return hex(near - y < 1 ? '#b1b169' : '#9ca25d');
      }

      return y < far ? hex('#86a698') : hex(y > 17 ? '#d9dfc0' : '#efe2bd');
    });
  }
};

const LEAVES = Array.from({ length: 11 }, (_, index) => {
  const angle = (index / 11) * Math.PI * 2 + 0.3;
  const reach = 7.9 + hash(index, 21) * 1.2;

  return { x: Math.cos(angle) * reach, z: Math.sin(angle) * reach, radius: 3.3 + hash(index, 22), hasBerry: index % 4 === 1 };
});

/** How far a point is outside the ribbon of the wreath, in px. Negative inside. */
const fromRibbon = (dx: number, dz: number): number => {
  const loop = Math.hypot((Math.abs(dx) - 3.2) / 1.5, dz + 8.4) - 2.3;
  const tail = dz < -9 && dz > -16 ? Math.abs(Math.abs(dx) - 1.4 - (-dz - 9) * 0.4) - 1.3 : Infinity;

  return Math.min(loop, tail);
};

const wreath: FixtureDesign = {
  kind: 'hanging',
  width: 1,
  variants: {
    orange: tones('#eab35a', '#d98c3f', '#a8562f'),
    olive: tones('#c0bd68', '#9aa152', '#647443'),
    russet: tones('#d98a5c', '#bf6343', '#8a3c33')
  },
  draw: (canvas, [light, base, dark]) => canvas.face(0, 28, 48, 84, (a, z) => {
    const [dx, dz] = [a - 14, z - 67];
    const ribbon = fromRibbon(dx, dz);

    if (ribbon < 1) {
      const isFold = Math.abs(dx) < 0.8 || (dz > -8 && dz < -7 && Math.abs(dx) > 2.5);

      return ribbon > 0 ? INK : hex(isFold ? '#4c6f6c' : dx < 0 ? '#86a698' : '#6d9288');
    }

    // Leaves overlap like roof tiles, so the last one that covers a point is on top
    const leaf = LEAVES.findLast(({ x, z: height, radius }) => Math.hypot(dx - x, dz - height) < radius);

    if (!leaf) {
      return LEAVES.some(({ x, z: height, radius }) => Math.hypot(dx - x, dz - height) < radius + 1.1) ? INK : TRANSPARENT;
    }

    const [lx, lz] = [dx - leaf.x, dz - leaf.z];

    if (leaf.hasBerry && Math.hypot(lx, lz) < 1.5) {
      return hex(lz - lx > 0.8 ? '#d9694a' : '#94352f');
    }

    if (Math.hypot(lx, lz) > leaf.radius - 0.8) {
      return mix(dark, INK, 0.35);
    }

    // Every leaf is lit from the upper left, and so is the wreath as a whole
    const lit = (lz - lx) / leaf.radius + (dz - dx) / 16;

    return lit > 0.75 ? light : lit > -0.7 ? base : dark;
  })
};

export const FIXTURES = {
  window: createWindow(2, 2),
  'wide-window': createWindow(3, 3),
  'round-window': roundWindow,
  door,
  portrait,
  landscape,
  wreath
} as const satisfies Record<string, FixtureDesign>;

export type FixtureName = keyof typeof FIXTURES;
