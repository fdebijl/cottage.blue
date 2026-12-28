import { lookUp, type Coloured, type Finish, type SurfaceKind } from '@cottage/core';

import { hex, mix, ramp, type Colour, type Ramp } from '../colour.ts';
import { hash, valueNoise } from '../noise.ts';
import { PixelBuffer } from '../pixel-buffer.ts';

const INK = hex('#4b3429');
const EARTH = hex('#a5815c');

/** Colours a surface by the distance in px from the left edge as you look at it, the height, and a seed per wall */
export type WallPattern = (px: number, z: number, seed: number) => Colour;

/** Colours the floor by the position in tiles */
export type FloorPattern = (x: number, y: number) => Colour;

interface FinishDesign<Pattern> extends Coloured {
  variants: Readonly<Record<string, Ramp>>;
  pattern: (tones: Ramp) => Pattern;
}

/** Where each floorboard starts, in tiles. Uneven on purpose. */
const BOARD_EDGES = Array.from({ length: 48 }).reduce<number[]>((edges) =>
  [...edges, edges.at(-1)! + 0.46 + hash(edges.length, 13) * 0.2], [0]);
const BOARD_LENGTH = 2.7;

/** Four tones of wood, then the gaps, the dark streaks and the light streaks */
const floorboards: FinishDesign<FloorPattern> = {
  variants: {
    oak: ramp('#c99e6b', '#c09261', '#d1a874', '#b98a5c', '#6d4a35', '#7d5438', '#f3d9a2'),
    birch: ramp('#dcc59d', '#d3ba90', '#e3d0ab', '#cbb186', '#92765a', '#a98a62', '#f6e9cb'),
    walnut: ramp('#9c7350', '#916a48', '#a67d59', '#886241', '#503629', '#62422f', '#c49b6d')
  },
  pattern: (tones) => (x, y) => {
    const [gap, dark, light] = tones.slice(4) as [Colour, Colour, Colour];
    const wobbled = y + (valueNoise(x * 2.3, y * 0.7, 3) - 0.5) * 0.05;
    const row = Math.max(0, BOARD_EDGES.findLastIndex((edge) => edge <= wobbled));
    const shifted = x + hash(row, 4) * 2.4;
    const board = Math.floor(shifted / BOARD_LENGTH);
    const fromEnd = shifted % BOARD_LENGTH;
    const fromEdge = wobbled - BOARD_EDGES[row]!;

    if (fromEdge < 0.055 || fromEnd < 0.045) {
      return gap;
    }

    const isPegColumn = (fromEnd > 0.1 && fromEnd < 0.17)
      || (fromEnd > BOARD_LENGTH - 0.14 && fromEnd < BOARD_LENGTH - 0.07);

    if (isPegColumn && Math.abs(fromEdge - 0.27) < 0.06) {
      return INK;
    }

    const grain = valueNoise(x * 1.8 + board * 9, y * 17, row + 2);
    const base = tones[Math.floor(hash(board, row, 7) * 4)]!;

    return grain > 0.7 ? mix(base, dark, 0.28) : grain < 0.25 ? mix(base, light, 0.35) : base;
  }
};

/** Side of a floor tile, two of which fit on a tile of the grid */
const TILE = 0.5;
const GROUT = 0.045;

/** Paints one stone or tile with a worn edge, or returns null for the grout around it */
const paintTile = (x: number, y: number, base: Colour, light: Colour, dark: Colour): Colour | null => {
  const wobble = (valueNoise(x * 3, y * 3, 14) - 0.5) * 0.03;
  const [a, b] = [((x + wobble) % TILE + TILE) % TILE, ((y + wobble) % TILE + TILE) % TILE];

  if (a < GROUT || b < GROUT) {
    return null;
  }

  const isWorn = valueNoise(x * 5, y * 5, 15) > 0.72;

  return Math.min(a, b) < GROUT * 2 ? mix(base, light, 0.4) : isWorn ? mix(base, dark, 0.14) : base;
};

/** Four tones, then the grout and the light on the edges */
const tiles: FinishDesign<FloorPattern> = {
  variants: {
    terracotta: ramp('#c17f5c', '#b87452', '#c98b67', '#ad694a', '#7d4d3a', '#e0ab84'),
    stone: ramp('#b3a78f', '#a99d86', '#bdb19a', '#9e927d', '#71675a', '#d6cbb0'),
    moss: ramp('#93a07a', '#8a9672', '#9dab85', '#808c69', '#59634a', '#bac59f')
  },
  pattern: (tones) => (x, y) => {
    const base = tones[Math.floor(hash(Math.floor(x / TILE), Math.floor(y / TILE), 8) * 4)]!;

    return paintTile(x, y, base, tones[5]!, tones[4]!) ?? tones[4]!;
  }
};

/** The two colours, then the grout and the light on the edges */
const chequer: FinishDesign<FloorPattern> = {
  variants: {
    barn: ramp('#e4d2ac', '#a8604b', '#7a5140', '#f3e3c0'),
    sage: ramp('#e4d2ac', '#8b9873', '#6c6f56', '#f3e3c0'),
    dusk: ramp('#dccfb2', '#7d9590', '#5f6b67', '#efe2c4')
  },
  pattern: (tones) => (x, y) => {
    const isOdd = (Math.floor(x / TILE) + Math.floor(y / TILE)) % 2 !== 0;

    return paintTile(x, y, tones[isOdd ? 1 : 0]!, tones[3]!, tones[2]!) ?? tones[2]!;
  }
};

const plaster: FinishDesign<WallPattern> = {
  variants: {
    cream: ramp('#f6e9cb', '#eedfbd', '#e4d2ac', '#d8c298'),
    sage: ramp('#dde2c3', '#d1d8b3', '#c3cba2', '#b2bb8e'),
    rose: ramp('#f1d3be', '#e8c4ad', '#dcb39b', '#cb9f88'),
    ochre: ramp('#efd498', '#e6c785', '#d9b672', '#c8a260'),
    russet: ramp('#d8a083', '#cd9173', '#be8164', '#a96f55'),
    dusk: ramp('#c5cec5', '#b7c2bb', '#a7b4ae', '#96a49f')
  },
  pattern: (tones) => (px, z, seed) => {
    if (hash(Math.floor(px), Math.floor(z), 5) > 0.992) {
      return mix(tones[3]!, EARTH, 0.3);
    }

    const blotch = valueNoise(px / 17, z / 10, seed + 20) * 0.65 + valueNoise(px / 5, z / 4, seed + 30) * 0.35;

    return tones[blotch > 0.62 ? 0 : blotch > 0.4 ? 1 : blotch > 0.27 ? 2 : 3]!;
  }
};

const SPRIG = ['...a...', '.a.a.a.', '.aaaaa.', '..aba..', '.a.b.a.', '..aba..', '...b...', '...b...'];
const STRIPE = 14;
const SPRIG_DISTANCE = 22;

/** Two tones of paper, then the leaves and the stems */
const wallpaper: FinishDesign<WallPattern> = {
  variants: {
    meadow: ramp('#f0e4c4', '#e6d8b4', '#93a07a', '#6f7b55'),
    berry: ramp('#eccfb8', '#e2c1a9', '#a8604b', '#7f4a3e'),
    honey: ramp('#ecd193', '#e2c482', '#b07a45', '#85583a'),
    dusk: ramp('#a9b8b1', '#9dada7', '#e4dcc0', '#c4bfa4')
  },
  pattern: (tones) => (px, z) => {
    const stripe = Math.floor(px / STRIPE);
    const across = Math.floor(px - stripe * STRIPE);
    // Every other row of leaves is shifted by half the distance
    const height = z + (stripe % 2 ? SPRIG_DISTANCE / 2 : 0);
    const row = SPRIG.length - 1 - Math.floor(((height % SPRIG_DISTANCE) + SPRIG_DISTANCE) % SPRIG_DISTANCE);
    const mark = SPRIG[row]?.[across - 3];

    if (mark === 'a' || mark === 'b') {
      return tones[mark === 'a' ? 2 : 3]!;
    }

    return tones[across < 1 || across > STRIPE - 2 ? 1 : 0]!;
  }
};

/** Light, base and dark tones, and the gaps in between */
const PAINTED_WOOD = {
  sage: ramp('#adb891', '#93a07a', '#808e6b', '#5d6a50'),
  cream: ramp('#f3e6c8', '#e2d1ab', '#cdb88f', '#97805f'),
  barn: ramp('#c57a62', '#ab614b', '#944f40', '#673830'),
  dusk: ramp('#a3b5af', '#84998f', '#728780', '#50625e'),
  oak: ramp('#c49b69', '#a57c52', '#8f6743', '#5f4230')
};

const panelling: FinishDesign<WallPattern> = {
  variants: PAINTED_WOOD,
  pattern: ([light, base, dark, gap]) => {
    const tones = [base!, mix(base!, dark!, 0.45), mix(base!, light!, 0.27), mix(base!, dark!, 0.3)];

    return (px, z, seed) => {
      const panel = Math.floor(px / 7);
      const fromEdge = px - panel * 7;

      if (fromEdge < 1) {
        return gap!;
      }

      if (fromEdge < 2.2) {
        return light!;
      }

      return valueNoise(px, z / 9, 6) > 0.7 ? dark! : tones[Math.floor(hash(panel, seed, 4) * tones.length)]!;
    };
  }
};

const WAINSCOT_WIDTH = 28;

/** Square panels in a frame */
const wainscot: FinishDesign<WallPattern> = {
  variants: PAINTED_WOOD,
  pattern: ([light, base, dark, gap]) => (px, z, seed) => {
    const a = px % WAINSCOT_WIDTH;
    const [left, right, bottom, top] = [a - 4, WAINSCOT_WIDTH - 4 - a, z - 9, 27 - z];
    const inside = Math.min(left, right, bottom, top);
    const face = valueNoise(px / 2, z / 8, seed + 6) > 0.72 ? mix(base!, dark!, 0.6) : base!;

    if (inside < 0) {
      return face;
    }

    if (inside < 1) {
      return gap!;
    }

    return inside < 3 ? (Math.min(right, bottom) < 3 ? light! : dark!) : mix(face, light!, 0.3);
  }
};

/** What rooms can be painted with. The variants are the names that a room refers to. */
export const FINISHES = {
  floor: { floorboards, tiles, chequer },
  wall: { plaster, wallpaper },
  panels: { panelling, wainscot }
} as const satisfies Record<SurfaceKind, Record<string, FinishDesign<FloorPattern> | FinishDesign<WallPattern>>>;

/** Falls back to the first one, so that a room with an unknown finish still has a floor and walls */
const resolve = <Pattern>(designs: Readonly<Record<string, FinishDesign<Pattern>>>, { type, variant }: Finish): Pattern => {
  const design = lookUp(designs, type) ?? Object.values(designs)[0]!;

  return design.pattern(lookUp(design.variants, variant) ?? Object.values(design.variants)[0]!);
};

export const floorPattern = (finish: Finish): FloorPattern => resolve<FloorPattern>(FINISHES.floor, finish);

export const wallPattern = (kind: 'wall' | 'panels', finish: Finish): WallPattern =>
  resolve<WallPattern>(FINISHES[kind], finish);

/** A flat sample of a finish, for choosing one */
export const drawSwatch = (kind: SurfaceKind, finish: Finish, width = 34, height = 25): PixelBuffer => {
  const swatch = new PixelBuffer(width, height);

  const colourAt = (): ((x: number, y: number) => Colour) => {
    if (kind === 'floor') {
      const pattern = floorPattern(finish);

      return (x, y) => pattern((x + 0.5) / 28 + 2, (y + 0.5) / 28 + 1);
    }

    const pattern = wallPattern(kind, finish);
    // Panels are only drawn below the rail, and their pattern depends on the height
    const bottom = kind === 'panels' ? 5 : 48;

    return (x, y) => pattern(x + 0.5, bottom + height - y - 0.5, 0);
  };

  const paint = colourAt();

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      swatch.set(x, y, paint(x, y));
    }
  }

  return swatch;
};
