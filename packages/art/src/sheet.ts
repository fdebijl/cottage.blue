import { toHex, TRANSPARENT, type Colour } from './colour.ts';
import type { PixelBuffer } from './pixel-buffer.ts';

/** Where a sprite is in its sheet, and which of its pixels belongs on the position of the object */
export interface Frame {
  x: number;
  y: number;
  width: number;
  height: number;
  anchorX: number;
  anchorY: number;
}

export type Frames = Readonly<Record<string, Frame>>;

/** Sprites that share one palette, so that a recolour only has to replace colours. Index 0 is transparent. */
export interface Sheet {
  width: number;
  height: number;
  pixels: Uint8Array;
  palette: Colour[];
  /** Palettes that recolour the whole sheet, in the order the variants were given */
  variants: Colour[][];
  frames: Frames;
}

export interface Sprite {
  name: string;
  image: PixelBuffer;
  /** The same drawing in other colours */
  variants?: readonly PixelBuffer[];
  /** The pixel of the image that belongs on the position of the object */
  anchor: { x: number; y: number };
}

export const MAX_COLOURS = 256;

/** Keeps the texture within what every phone supports */
const SHEET_WIDTH = 1024;

/** Trims the sprites, places them in rows and indexes their colours */
export const packSheet = (sprites: readonly Sprite[]): Sheet => {
  const trimmed = sprites.map((sprite) => {
    const bounds = sprite.image.bounds();

    if (!bounds) {
      throw new Error(`Sprite ${sprite.name} is empty`);
    }

    return { ...sprite, bounds };
  });

  const frames: Record<string, Frame> = {};
  const widest = Math.max(...trimmed.map(({ bounds }) => bounds.width));
  const limit = Math.max(widest, Math.min(SHEET_WIDTH, trimmed.reduce((sum, { bounds }) => sum + bounds.width, 0)));
  let x = 0;
  let y = 0;
  let rowHeight = 0;
  let width = 0;

  for (const { name, anchor, bounds } of trimmed.toSorted((a, b) => b.bounds.height - a.bounds.height)) {
    if (x + bounds.width > limit) {
      x = 0;
      y += rowHeight;
      rowHeight = 0;
    }

    frames[name] = {
      x,
      y,
      width: bounds.width,
      height: bounds.height,
      anchorX: anchor.x - bounds.x,
      anchorY: anchor.y - bounds.y
    };
    x += bounds.width;
    width = Math.max(width, x);
    rowHeight = Math.max(rowHeight, bounds.height);
  }

  const height = y + rowHeight;
  const pixels = new Uint8Array(width * height);
  const variantCount = sprites[0]?.variants?.length ?? 0;
  // Pixels only share an index if they have the same colour in every variant, so replacing the palette is always exact
  const palettes: Colour[][] = Array.from({ length: variantCount + 1 }, () => [TRANSPARENT]);
  const indices = new Map<string | Colour, number>();

  for (const { name, image, variants = [], bounds } of trimmed) {
    const frame = frames[name]!;

    if (variants.length !== variantCount) {
      throw new Error(`Sprite ${name} has ${variants.length} variants instead of ${variantCount}`);
    }

    for (let row = 0; row < bounds.height; row++) {
      for (let column = 0; column < bounds.width; column++) {
        const colours = [image, ...variants].map((drawing) => drawing.get(bounds.x + column, bounds.y + row));

        if (colours[0] === TRANSPARENT) {
          continue;
        }

        const key = variantCount ? colours.join() : colours[0]!;
        let index = indices.get(key);

        if (index === undefined) {
          index = palettes[0]!.length;
          indices.set(key, index);
          colours.forEach((colour, variant) => palettes[variant]!.push(colour));
        }

        pixels[(frame.y + row) * width + frame.x + column] = index;
      }
    }
  }

  const [palette, ...variants] = palettes as [Colour[], ...Colour[][]];

  if (palette.length > MAX_COLOURS) {
    throw new Error(`A sheet can hold ${MAX_COLOURS} colours, but this one needs ${palette.length}`);
  }

  // Object order follows the packing, which depends on the drawings. The given order is easier to read.
  return {
    width,
    height,
    pixels,
    palette,
    variants,
    frames: Object.fromEntries(sprites.map(({ name }) => [name, frames[name]!]))
  };
};

/** Palette entries and the colours to replace them with */
export type Replacements = Readonly<Record<number, string>>;

/** Lists what to replace for every colour a player can pick, given in the order of the variants of the sheet */
export const describeVariants = ({ palette, variants }: Sheet, names: readonly string[]): Record<string, Replacements> =>
  Object.fromEntries(names.map((name, variant) => {
    const colours = [palette, ...variants][variant]!;

    return [name, Object.fromEntries(colours.flatMap((colour, index) =>
      (colour === palette[index] ? [] : [[index, toHex(colour)]])))];
  }));
