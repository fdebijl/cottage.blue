import { ROTATIONS, rotateFootprint } from '@cottage/core';
import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';

import { hex } from '../colour.ts';
import { HALF_TILE_HEIGHT } from '../iso.ts';
import type { AssetManifest } from '../manifest.ts';
import { decodePng } from '../png.ts';
import type { Sheet } from '../sheet.ts';
import { FURNITURE, type FurnitureDesign } from './designs.ts';
import { drawFurniture, drawPlaceholder, furnitureFrame, seatShadowFrame } from './sheet.ts';
import { drawSolid } from './solid.ts';

const DESIGNS = Object.entries<FurnitureDesign>(FURNITURE).map(([name, design]) => ({ name, design }));
const assets = new URL('../../assets/', import.meta.url);

/** The colours of one frame, row by row */
const readFrame = (sheet: Sheet, name: string, palette = sheet.palette): number[] => {
  const { x, y, width, height } = sheet.frames[name]!;

  return Array.from({ length: width * height }, (_, index) =>
    palette[sheet.pixels[(y + Math.floor(index / width)) * sheet.width + x + (index % width)]!]!);
};

describe.each(DESIGNS)('$name', ({ name, design }) => {
  const { asset, sheet } = drawFurniture(name, design);

  it('matches the files in assets (if not, run `npm run art`)', async () => {
    const manifest = JSON.parse(await readFile(new URL('manifest.json', assets), 'utf8')) as AssetManifest;
    const image = await decodePng(await readFile(new URL(`furniture/${asset.image}`, assets)));

    expect(manifest.furniture[name]).toEqual(JSON.parse(JSON.stringify(asset)));
    expect(image.palette).toEqual(sheet.palette);
    expect(Buffer.from(image.pixels).equals(sheet.pixels)).toBe(true);
  });

  it('is made of boxes that do not overlap, so there is an order to draw them in', () => {
    const blocks = design.blocks(Object.values(design.variants)[0]!);

    const overlapping = blocks.flatMap((a, index) => blocks.slice(index + 1).filter((b) =>
      Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 1e-6
      && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 1e-6
      && Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0) > 1e-6));

    expect(overlapping).toEqual([]);
  });

  it('stays within the space it takes up', () => {
    for (const rotation of ROTATIONS) {
      const { width, depth } = rotateFootprint(design.footprint, rotation);
      const { anchorY, height } = sheet.frames[furnitureFrame(rotation, 'view')]!;

      expect(anchorY).toBeLessThanOrEqual(design.height + 1);
      expect(height - anchorY).toBeLessThanOrEqual((width + depth) * HALF_TILE_HEIGHT + 1);
    }
  });

  it('recolours exactly by replacing the palette', () => {
    Object.entries(design.variants).forEach(([colour, tones], index) => {
      const palette = sheet.palette.map((original, entry) => {
        const replacement = asset.variants[colour]![entry];

        return replacement ? hex(replacement) : original;
      });

      expect(palette).toEqual(index ? sheet.variants[index - 1] : sheet.palette);

      const { image } = drawSolid({ ...design, blocks: design.blocks(tones) }, 1);
      const bounds = image.bounds()!;
      const redrawn = Array.from({ length: bounds.width * bounds.height }, (_, pixel) =>
        image.get(bounds.x + (pixel % bounds.width), bounds.y + Math.floor(pixel / bounds.width)));

      expect(readFrame(sheet, furnitureFrame(1, 'view'), palette)).toEqual(redrawn);
    });
  });
});

describe('drawPlaceholder', () => {
  it('stands in for every view and shadow', () => {
    const { frames } = drawPlaceholder(drawFurniture('sofa', FURNITURE.sofa).asset);

    for (const rotation of ROTATIONS) {
      expect(frames).toHaveProperty(furnitureFrame(rotation, 'view'));
      expect(frames).toHaveProperty(furnitureFrame(rotation, 'shadow'));
    }
  });
});

describe('sofa', () => {
  const { sheet } = drawFurniture('sofa', FURNITURE.sofa);

  it('is lit from the upper left in every view, so no view mirrors another', () => {
    const views = ROTATIONS.map((rotation) => {
      const name = furnitureFrame(rotation, 'view');
      const { width } = sheet.frames[name]!;
      const colours = readFrame(sheet, name);

      return { colours, mirrored: colours.map((_, i) => colours[i - (i % width) + width - 1 - (i % width)]!) };
    });

    for (const { mirrored } of views) {
      expect(views.some(({ colours }) => colours.join() === mirrored.join())).toBe(false);
    }
  });

  it('gets the shadow of a sitter on its cushions, and nowhere else', () => {
    const { seats = [], blocks, variants } = FURNITURE.sofa as FurnitureDesign;
    const cushion = blocks(variants.russet!).at(-1)!.top;
    const colour = typeof cushion === 'function' ? cushion(1.4, 0.6) : cushion!;

    seats.forEach((_, seat) => {
      const shadow = sheet.frames[seatShadowFrame(0, seat)]!;
      const view = sheet.frames[furnitureFrame(0, 'view')]!;
      const shaded = readFrame(sheet, seatShadowFrame(0, seat)).flatMap((pixel, index) => {
        const x = view.anchorX - shadow.anchorX + (index % shadow.width);
        const y = view.anchorY - shadow.anchorY + Math.floor(index / shadow.width);

        return pixel ? [readFrame(sheet, furnitureFrame(0, 'view'))[y * view.width + x]!] : [];
      });

      expect(shaded.length).toBeGreaterThan(150);
      // Cushions have a light tone, a slightly darker one and inked edges
      expect(new Set(shaded).size).toBeLessThanOrEqual(3);
      expect(shaded).toContain(colour);
    });
  });

  it('covers whoever sits in it more from behind than from the front', () => {
    const covered = ROTATIONS.map((rotation) =>
      readFrame(sheet, furnitureFrame(rotation, 'front')).filter(Boolean).length);

    expect(Math.min(covered[1]!, covered[2]!)).toBeGreaterThan(2 * Math.max(covered[0]!, covered[3]!));
  });
});
