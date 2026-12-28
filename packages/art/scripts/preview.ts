import { ROTATIONS, rotateFootprint } from '@cottage/core';
import { mkdir, writeFile } from 'node:fs/promises';

import { alphaOf, hex, mix, withAlpha } from '../src/colour.ts';
import { DIRECTIONS } from '../src/direction.ts';
import { FURNITURE, type FurnitureDesign } from '../src/furniture/designs.ts';
import { drawSolid } from '../src/furniture/solid.ts';
import { HALF_TILE_HEIGHT, HALF_TILE_WIDTH, type ScreenPoint } from '../src/iso.ts';
import { MOTH_BODIES, type MothBodyName } from '../src/moth/bodies.ts';
import { drawMoth, drawMothShadow, MOTH_ANCHOR, MOTH_HEIGHT, MOTH_WIDTH } from '../src/moth/draw.ts';
import { MOTH_POSES } from '../src/moth/poses.ts';
import { PixelBuffer } from '../src/pixel-buffer.ts';
import { encodePng } from '../src/png.ts';
import { packSheet } from '../src/sheet.ts';

const SCALE = 3;
const FLOOR = [hex('#d1a874'), hex('#c99e6b')] as const;

const output = new URL('../../../previews/art/', import.meta.url);

/** Draws an image with its anchor on a point, blending what is translucent */
const place = (target: PixelBuffer, image: PixelBuffer, anchor: ScreenPoint, at: ScreenPoint): void => {
  for (let y = 0; y < image.height; y++) {
    for (let x = 0; x < image.width; x++) {
      const colour = image.get(x, y);
      const [px, py] = [at.x - anchor.x + x, at.y - anchor.y + y];

      if (colour) {
        target.set(px, py, mix(target.get(px, py), withAlpha(colour, 1), alphaOf(colour) / 255));
      }
    }
  }
};

type Cell = (target: PixelBuffer, corner: ScreenPoint) => void;

/** Saves a grid of drawings on a floor-coloured background, enlarged like the reference images */
const save = async (name: string, rows: Cell[][], width: number, height: number): Promise<void> => {
  const grid = new PixelBuffer(width * rows[0]!.length, height * rows.length);

  rows.forEach((cells, row) => cells.forEach((_, column) =>
    grid.rect(column * width, row * height, width, height, FLOOR[(row + column) % 2]!)));
  rows.forEach((cells, row) => cells.forEach((draw, column) => draw(grid, { x: column * width, y: row * height })));

  const { width: columns, height: lines, pixels, palette } = packSheet([{ name, image: grid, anchor: { x: 0, y: 0 } }]);
  const large = new Uint8Array(pixels.length * SCALE ** 2);

  for (let index = 0; index < large.length; index++) {
    const x = Math.floor((index % (columns * SCALE)) / SCALE);
    const y = Math.floor(index / (columns * SCALE) / SCALE);

    large[index] = pixels[y * columns + x]!;
  }

  const png = await encodePng({ width: columns * SCALE, height: lines * SCALE, pixels: large, palette });

  await writeFile(new URL(`${name}.png`, output), png);
};

/** Saves a sprite as it is, without trimming or enlarging it */
const saveSprite = async (name: string, image: PixelBuffer): Promise<void> => {
  const { palette, pixels, width, frames } = packSheet([{ name, image, anchor: { x: 0, y: 0 } }]);
  const { anchorX, anchorY, height } = frames[name]!;
  const whole = new Uint8Array(image.width * image.height);

  for (let y = 0; y < height; y++) {
    whole.set(pixels.subarray(y * width, (y + 1) * width), (y - anchorY) * image.width - anchorX);
  }

  const png = await encodePng({ width: image.width, height: image.height, pixels: whole, palette });

  await writeFile(new URL(`sprites/${name}.png`, output), png);
};

await mkdir(new URL('sprites/', output), { recursive: true });

for (const [body, { palette }] of Object.entries(MOTH_BODIES) as [MothBodyName, (typeof MOTH_BODIES)[MothBodyName]][]) {
  const held = body === 'pip' ? 'strawberry' : 'mug';

  await Promise.all(DIRECTIONS.map((direction, turn) =>
    saveSprite(`${body}-${direction}`, drawMoth({ body, palette, hat: null, held }, turn * 45))));

  const looks = [{ hat: null, held: null }, { hat: 'toadstool', held: 'mug' }] as const;

  for (const look of looks) {
    const rows = Object.values(MOTH_POSES).flat().map((pose) => DIRECTIONS.map((_, turn): Cell => (grid, corner) => {
      const at = { x: corner.x + MOTH_ANCHOR.x, y: corner.y + MOTH_ANCHOR.y };

      place(grid, drawMothShadow(body), MOTH_ANCHOR, at);
      place(grid, drawMoth({ body, palette, ...look }, turn * 45, pose), MOTH_ANCHOR, at);
    }));

    await save(`moth-${body}${look.hat ? '-dressed' : ''}`, rows, MOTH_WIDTH, MOTH_HEIGHT + 4);
  }
}

for (const [name, design] of Object.entries<FurnitureDesign>(FURNITURE)) {
  const { width, depth } = design.footprint;
  const cellWidth = (width + depth) * HALF_TILE_WIDTH + 24;
  const cellHeight = (width + depth) * HALF_TILE_HEIGHT + design.height + 24;

  const rows = Object.values(design.variants).map((tones) => ROTATIONS.map((rotation): Cell => (grid, corner) => {
    const { image, shadow } = drawSolid({ ...design, blocks: design.blocks(tones) }, rotation);
    const at = {
      x: corner.x + 12 + rotateFootprint(design.footprint, rotation).depth * HALF_TILE_WIDTH,
      y: corner.y + 12 + design.height
    };

    place(grid, shadow, shadow.origin, at);
    place(grid, image, image.origin, at);
  }));

  await save(`furniture-${name}`, rows, cellWidth, cellHeight);
}
