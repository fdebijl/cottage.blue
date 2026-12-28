import { hex, mix, TRANSPARENT, type Colour } from '../colour.ts';
import type { MothPalette } from './palettes.ts';

const EYE = hex('#3f2c48');
const SHINE = hex('#fffaec');

/** One pixel of the mantle, in the coordinates of the wing instead of the screen */
export interface WingPoint {
  /** Angle around the body in radians, from -PI to PI, where 0 is the front */
  angle: number;
  y: number;
  /** Row of the hem at this angle */
  hem: number;
  /** Radius of the body on this row */
  radius: number;
  /** 0 at the collar, 1 at the hem */
  drop: number;
  /** Index of the wing tone, from 0 (light) to 3 (dark) */
  tone: number;
  palette: MothPalette;
  /** Horizontal distance in px to a spot at this angle on either wing, or null if it faces away */
  distanceTo: (angle: number) => number | null;
}

export type WingPattern = (point: WingPoint) => Colour;

const eyespot = ({ y, palette, distanceTo }: WingPoint, angle: number, row: number, size: number): Colour => {
  const dx = distanceTo(angle);

  if (dx === null) {
    return TRANSPARENT;
  }

  const distance = Math.hypot(dx, y - row) / size;

  if (distance < 5 && Math.hypot(dx + 1.4, y - row + 1.8) < 1.6 * size) {
    return SHINE;
  }

  if (distance < 4.4) {
    return EYE;
  }

  if (distance < 6.4) {
    return palette.accent;
  }

  return distance < 8.1 ? palette.accent2 : TRANSPARENT;
};

/** Eyespots on both sides and the back, with a pale hem */
export const moonspot: WingPattern = (point) => {
  const { angle, y, hem, radius, tone, palette } = point;
  const spot = eyespot(point, 0.8, hem - 14, 0.86) || eyespot(point, 2.5, hem - 17, 1);

  if (spot !== TRANSPARENT) {
    return spot;
  }

  if (y > hem - 4) {
    return palette.trim;
  }

  const isVein = [1.35, 1.85, 2.2].some((vein) => Math.abs(Math.abs(angle) - vein) * radius < 0.55);

  return palette.wing[isVein ? Math.min(3, tone + 1) : tone]!;
};

/** A pale shoulder band and hem */
export const band: WingPattern = ({ angle, y, hem, drop, tone, palette }) => {
  const wave = drop + Math.sin(angle * 7) * 1.3 * 0.03;
  const trim = mix(palette.trim, palette.wing[3]!, tone * 0.13);

  if (wave < 0.3) {
    return trim;
  }

  if (wave < 0.42) {
    return palette.wing[Math.min(3, tone + 1)]!;
  }

  return y > hem - 2.6 ? trim : palette.wing[tone]!;
};

/** A wavy line, translucent wing windows and a dotted hem */
export const windows: WingPattern = ({ angle, y, hem, tone, palette, distanceTo }) => {
  const fromHem = hem - y;
  const darkest = palette.wing[3]!;

  if (fromHem < 2.5) {
    return darkest;
  }

  if (fromHem < 6) {
    return Math.floor(angle * 9 + 40) % 2 ? palette.trim : palette.wing[Math.min(3, tone + 1)]!;
  }

  if (fromHem < 7.4) {
    return darkest;
  }

  const wave = fromHem - 17 - Math.sin(angle * 8) * 1.6;

  if (Math.abs(wave) < 1.1) {
    return palette.line;
  }

  if (wave > 0 && wave < 3.4) {
    return darkest;
  }

  for (const [spot, row, size] of [[1.02, 25, 0.9], [2.35, 25.5, 1]] as const) {
    const dx = distanceTo(spot);

    if (dx !== null) {
      const u = Math.abs(dx) / size;
      const v = (fromHem - row) / size + 3;
      const halfWidth = (7 - v) * 0.52;

      if (v > -3 && v < 7 && u < halfWidth) {
        return u > halfWidth - 1.3 || v < -1.8 ? darkest : palette.accent;
      }
    }
  }

  return palette.wing[wave < 0 ? tone : Math.min(3, tone)]!;
};
