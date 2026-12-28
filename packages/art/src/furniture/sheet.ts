import { ROTATIONS, type Footprint, type Rotation } from '@cottage/core';

import { hex, toHex } from '../colour.ts';
import { packSheet, type Frames, type Sheet, type Sprite } from '../sheet.ts';
import type { FurnitureDesign } from './designs.ts';
import { drawSolid, type Seat } from './solid.ts';

/** What the renderer needs to know about a piece of furniture, next to its PNG */
export interface FurnitureAsset {
  /** Name of the PNG, which holds all four rotations */
  image: string;
  footprint: Footprint;
  /** Heights are in native pixels */
  height: number;
  /** Height of a top that can hold other items, or null if nothing can stand on it */
  surface: number | null;
  seats: readonly Seat[];
  frames: Frames;
  /** The palette entries to replace for every colour a player can pick. The default colour replaces nothing. */
  variants: Readonly<Record<string, Readonly<Record<number, string>>>>;
}

export interface AssetManifest {
  furniture: Readonly<Record<string, FurnitureAsset>>;
}

/** `view` is the whole piece, `front` the part that covers whoever sits in it, and `shadow` lies on the floor */
export type FurnitureLayer = 'view' | 'front' | 'shadow';

export const furnitureFrame = (rotation: Rotation, layer: FurnitureLayer): string => `${layer}-${rotation}`;

/** The shadow of whoever sits on a seat, which goes on top of the view */
export const seatShadowFrame = (rotation: Rotation, seat: number): string => `seat-${seat}-${rotation}`;

export const drawFurniture = (name: string, design: FurnitureDesign): { asset: FurnitureAsset; sheet: Sheet } => {
  const { footprint, height, surface = null, seats = [], variants, blocks, occupied } = design;
  const colours = Object.keys(variants);

  const sprites = ROTATIONS.flatMap((rotation): Sprite[] => {
    const views = colours.map((colour) =>
      drawSolid({ footprint, height, occupied, seats, blocks: blocks(variants[colour]!) }, rotation));

    const layers = (['view', 'front', 'shadow'] as const).flatMap((layer) => {
      const key = layer === 'view' ? 'image' : layer;
      const [image, ...recoloured] = views.map((view) => view[key]).filter((canvas) => canvas !== null);

      return image
        ? [{ name: furnitureFrame(rotation, layer), image, variants: recoloured, anchor: image.origin }]
        : [];
    });

    const seatShadows = seats.flatMap((_, seat): Sprite[] => {
      const [image, ...recoloured] = views.map((view) => view.seatShadows[seat]!);

      // A high backrest can hide the whole seat
      return image?.bounds()
        ? [{ name: seatShadowFrame(rotation, seat), image, variants: recoloured, anchor: image.origin }]
        : [];
    });

    return [...layers, ...seatShadows];
  });

  const sheet = packSheet(sprites);

  const replacements = [sheet.palette, ...sheet.variants].map((palette) =>
    Object.fromEntries(palette.flatMap((colour, index) =>
      (colour === sheet.palette[index] ? [] : [[index, toHex(colour)]]))));

  return {
    sheet,
    asset: {
      image: `${name}.png`,
      footprint,
      height,
      surface,
      seats,
      frames: sheet.frames,
      variants: Object.fromEntries(colours.map((colour, index) => [colour, replacements[index]!]))
    }
  };
};

/** A plain box in place of furniture whose image is missing, so that everything on and around it still makes sense */
export const drawPlaceholder = ({ footprint, height }: FurnitureAsset): Sheet => {
  const { width, depth } = footprint;

  return drawFurniture('placeholder', {
    footprint,
    height,
    variants: { plain: [hex('#e4d2ac'), hex('#d8c298'), hex('#b8a47c')] },
    blocks: ([light, base]) => [
      { x0: 0.08, x1: width - 0.08, y0: 0.08, y1: depth - 0.08, z0: 0, z1: height, side: base, top: light }
    ]
  }).sheet;
};
