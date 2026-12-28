import { hex, type Colour } from '../colour.ts';
import type { MothPaletteName } from './palettes.ts';
import { band, moonspot, windows, type WingPattern } from './patterns.ts';

/** Measurements in native pixels. Every `y` is a row of the 140 × 130 sprite, whose floor is at row 118. */
export interface MothBody {
  /** The colours this body was designed with */
  palette: MothPaletteName;
  pattern: WingPattern;
  /** Extra height of the hair on top of the head */
  tuft: number;
  head: { y: number; rx: number; ry: number; exponent: number };
  eyes: { radius: number; spread: number; dy: number; lid: number };
  ruff: { y: number; radius: number; height: number; tuftRadius: number; tufts: number };
  mantle: {
    /** Pairs of row and radius, from the collar to the hem */
    profile: readonly (readonly [y: number, radius: number])[];
    /** Half the width of the opening at the front, or 0 if it is closed */
    opening: number;
    hasSeam: boolean;
    /** How much wider the mantle is seen from the front than from the side */
    flare: number;
    /** How far the opening parts towards the hem */
    parting: number;
    hem: (angle: number) => number;
  };
  feet: { spread: number; radius: number };
  antennae: { dx: number; dy: number; curl: number; bow: number; comb: number; combStep: number };
  /** Length of the hindwing tails, or 0 for none */
  tails: number;
  hands: { y: number; width: number; height: number; reach: number; paw: number };
  mug: Colour;
}

export const MOTH_BODIES = {
  luna: {
    palette: 'sage',
    pattern: moonspot,
    tuft: 0,
    head: { y: 66, rx: 18, ry: 15.5, exponent: 2.3 },
    eyes: { radius: 5.2, spread: 0.55, dy: 1, lid: 0 },
    ruff: { y: 81, radius: 17, height: 6, tuftRadius: 3.6, tufts: 13 },
    mantle: {
      profile: [[80, 14], [84, 17], [91, 20.5], [100, 24], [108, 25.5], [113, 24.5]],
      opening: 3.6,
      hasSeam: true,
      flare: 0,
      parting: 9,
      hem: (angle) => 1.1 * Math.cos(angle * 6)
    },
    feet: { spread: 6, radius: 5.2 },
    antennae: { dx: 18, dy: 21, curl: 7, bow: 2.6, comb: 4.6, combStep: 3 },
    tails: 33,
    hands: { y: 91, width: 10, height: 9, reach: 20, paw: 3.4 },
    mug: hex('#d9736a')
  },
  pip: {
    palette: 'rose',
    pattern: band,
    tuft: 2,
    head: { y: 77.5, rx: 17, ry: 13.8, exponent: 2.4 },
    eyes: { radius: 5.2, spread: 0.6, dy: 1, lid: 0 },
    ruff: { y: 92.5, radius: 13, height: 4, tuftRadius: 3, tufts: 11 },
    mantle: {
      profile: [[92, 11], [95, 14.5], [101, 18.5], [108, 21], [114, 20.5]],
      opening: 0,
      hasSeam: false,
      flare: 0,
      parting: 9,
      hem: (angle) => 1.3 * Math.cos(angle * 7)
    },
    feet: { spread: 6, radius: 4.4 },
    antennae: { dx: 10, dy: 14, curl: 4, bow: 2, comb: 4.2, combStep: 2 },
    tails: 0,
    hands: { y: 100, width: 8, height: 9, reach: 17, paw: 3 },
    mug: hex('#c79f55')
  },
  atlas: {
    palette: 'russet',
    pattern: windows,
    tuft: 0,
    head: { y: 60, rx: 18, ry: 15.5, exponent: 2.3 },
    eyes: { radius: 5, spread: 0.56, dy: 1, lid: 1.3 },
    ruff: { y: 75, radius: 18.5, height: 7, tuftRadius: 3.8, tufts: 13 },
    mantle: {
      profile: [[74, 15.5], [79, 18.5], [87, 22], [97, 25.5], [106, 28.5], [113, 29]],
      opening: 3.4,
      hasSeam: false,
      flare: 0.22,
      parting: 7,
      hem: (angle) => 1.6 * Math.cos(angle * 8)
    },
    feet: { spread: 6.5, radius: 5.5 },
    antennae: { dx: 20, dy: 17, curl: 8, bow: 3.5, comb: 6.6, combStep: 2 },
    tails: 0,
    hands: { y: 87, width: 10, height: 9, reach: 22, paw: 3.6 },
    mug: hex('#7f9b7a')
  }
} as const satisfies Record<string, MothBody>;

export type MothBodyName = keyof typeof MOTH_BODIES;
