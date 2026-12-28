import { hex, ramp, type Colour, type Ramp } from '../colour.ts';

export interface MothPalette {
  wing: Ramp;
  trim: Colour;
  line: Colour;
  accent: Colour;
  accent2: Colour;
  fur: Ramp;
  antennae: Ramp;
  tailTip: Colour;
  iris: Colour;
}

/** Every palette works on every body */
export const MOTH_PALETTES = {
  sage: {
    wing: ramp('#e2e8b6', '#bfd296', '#94b27e', '#698b69'),
    trim: hex('#f9ebd3'),
    line: hex('#a5617c'),
    accent: hex('#eebb55'),
    accent2: hex('#d98379'),
    fur: ramp('#fffaec', '#f9ebd3', '#ead3b9', '#cda99b'),
    antennae: ramp('#edcf96', '#c99a68', '#94684f'),
    tailTip: hex('#e7a79b'),
    iris: hex('#7a62a8')
  },
  rose: {
    wing: ramp('#fbdccd', '#f0b4a8', '#da8788', '#ad5f76'),
    trim: hex('#f7dd93'),
    line: hex('#f7dd93'),
    accent: hex('#f7dd93'),
    accent2: hex('#b84f69'),
    fur: ramp('#fff8d8', '#fbe8ac', '#ecca80', '#c89a68'),
    antennae: ramp('#f4b3a8', '#d27c80', '#96506a'),
    tailTip: hex('#f7dd93'),
    iris: hex('#a05a86')
  },
  russet: {
    wing: ramp('#e8a067', '#ca7342', '#a04e35', '#73333a'),
    trim: hex('#eebb55'),
    line: hex('#f9ebd3'),
    accent: hex('#f9ebd3'),
    accent2: hex('#eebb55'),
    fur: ramp('#fdeccc', '#f2d2a2', '#d9a974', '#ad7757'),
    antennae: ramp('#eebb55', '#c98f43', '#855038'),
    tailTip: hex('#eebb55'),
    iris: hex('#a8623a')
  },
  dusk: {
    wing: ramp('#9389ac', '#6b618b', '#4e446b', '#372e50'),
    trim: hex('#dcb25e'),
    line: hex('#dcb25e'),
    accent: hex('#eebb55'),
    accent2: hex('#cf8d68'),
    fur: ramp('#f3e6d3', '#dcc6b1', '#ba9c94', '#8c6f7a'),
    antennae: ramp('#dcb25e', '#a87f4c', '#5d4350'),
    tailTip: hex('#dcb25e'),
    iris: hex('#c08a3e')
  },
  ermine: {
    wing: ramp('#fffaf0', '#f6eada', '#e4d1c1', '#c2a8a4'),
    trim: hex('#f6eada'),
    line: hex('#b8485a'),
    accent: hex('#4a3548'),
    accent2: hex('#b8485a'),
    fur: ramp('#ffffff', '#fbf3e6', '#ebdccd', '#c9b2ac'),
    antennae: ramp('#7d6470', '#5b4456', '#3f2c40'),
    tailTip: hex('#4a3548'),
    iris: hex('#5f7fa0')
  },
  tiger: {
    wing: ramp('#a06d4b', '#7d4f3b', '#603a35', '#46292f'),
    trim: hex('#e58d48'),
    line: hex('#f9ebd3'),
    accent: hex('#f6e0b4'),
    accent2: hex('#e2703f'),
    fur: ramp('#fde9d2', '#f5c39a', '#df946b', '#b0634f'),
    antennae: ramp('#f6e0b4', '#c99a72', '#7d4f3b'),
    tailTip: hex('#e58d48'),
    iris: hex('#6f8a4e')
  }
} as const satisfies Record<string, MothPalette>;

export type MothPaletteName = keyof typeof MOTH_PALETTES;
