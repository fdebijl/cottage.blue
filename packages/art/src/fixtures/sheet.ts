import { WALLS, type FixtureType, type Wall } from '@cottage/core';

import { hex } from '../colour.ts';
import { HALF_TILE_WIDTH } from '../iso.ts';
import { describeVariants, packSheet, type Frames, type Replacements, type Sheet } from '../sheet.ts';
import type { FixtureDesign, WindowGlass } from './designs.ts';
import { INK, WallCanvas } from './wall-canvas.ts';

/** What the renderer needs to know about something on a wall, next to its PNG */
export interface FixtureAsset extends FixtureType {
  /** Name of the PNG, which holds it on both walls */
  image: string;
  /** What sunlight falls through, or null if it lets in none */
  glass: WindowGlass | null;
  /** One frame per wall. The anchor is the foot of the wall, at the end nearest to the back corner. */
  frames: Frames;
  variants: Readonly<Record<string, Replacements>>;
}

export const fixtureFrame = (wall: Wall): string => wall;

export const drawFixture = (name: string, design: FixtureDesign): { asset: FixtureAsset; sheet: Sheet } => {
  const { kind, width, variants, glass = null, draw } = design;

  const sheet = packSheet(WALLS.map((wall) => {
    const [image, ...recoloured] = Object.values(variants).map((tones) => {
      const canvas = new WallCanvas(wall, width);

      draw(canvas, tones);

      return canvas.image;
    });

    return { name: fixtureFrame(wall), image: image!, variants: recoloured, anchor: image!.origin };
  }));

  return {
    sheet,
    asset: {
      image: `${name}.png`,
      kind,
      width,
      glass,
      frames: sheet.frames,
      variants: describeVariants(sheet, Object.keys(variants))
    }
  };
};

/** A plain board in place of something whose image is missing */
export const drawFixturePlaceholder = ({ kind, width }: FixtureAsset): Sheet => {
  const right = width * HALF_TILE_WIDTH - 5;
  const [bottom, top] = kind === 'door' ? [0, 86] : [48, 84];

  return drawFixture('placeholder', {
    kind,
    width,
    variants: { plain: [hex('#e4d2ac'), hex('#d8c298'), hex('#b8a47c')] },
    draw: (canvas, [, base]) => canvas.face(5, right, bottom, top, (a, z) =>
      (Math.min(a - 5, right - a, z - bottom, top - z) < 1 ? INK : base))
  }).sheet;
};
