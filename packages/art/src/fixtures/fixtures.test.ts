import { WALLS } from '@cottage/core';
import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';

import { hex, TRANSPARENT } from '../colour.ts';
import { HALF_TILE_HEIGHT, HALF_TILE_WIDTH } from '../iso.ts';
import type { AssetManifest } from '../manifest.ts';
import { decodePng } from '../png.ts';
import { WALL_HEIGHT } from '../room/walls.ts';
import { FIXTURES, type FixtureDesign } from './designs.ts';
import { drawFixture, drawFixturePlaceholder, fixtureFrame } from './sheet.ts';
import { INK, WallCanvas } from './wall-canvas.ts';

const DESIGNS = Object.entries<FixtureDesign>(FIXTURES).map(([name, design]) => ({ name, design }));
const assets = new URL('../../assets/', import.meta.url);

describe.each(DESIGNS)('$name', ({ name, design }) => {
  const { asset, sheet } = drawFixture(name, design);

  it('matches the files in assets (if not, run `npm run art`)', async () => {
    const manifest = JSON.parse(await readFile(new URL('manifest.json', assets), 'utf8')) as AssetManifest;
    const image = await decodePng(await readFile(new URL(`fixtures/${asset.image}`, assets)));

    expect(manifest.fixtures[name]).toEqual(JSON.parse(JSON.stringify(asset)));
    expect(image.palette).toEqual(sheet.palette);
    expect(Buffer.from(image.pixels).equals(sheet.pixels)).toBe(true);
  });

  it('stays within its tiles and below the top beam', () => {
    for (const wall of WALLS) {
      const { anchorX, anchorY, width } = sheet.frames[fixtureFrame(wall)]!;
      const [left, right] = [-anchorX, width - anchorX];
      const slot = design.width * HALF_TILE_WIDTH;

      // The mat of a door reaches into the room, on the other side of the back corner
      const mat = design.kind === 'door' ? HALF_TILE_WIDTH : 0;

      expect(left).toBeGreaterThanOrEqual(wall === 'left' ? -slot : -mat);
      expect(right).toBeLessThanOrEqual(wall === 'left' ? mat : slot);
      expect(anchorY).toBeLessThan(WALL_HEIGHT - 10);
    }
  });

  it('recolours by replacing the palette', () => {
    Object.keys(design.variants).forEach((variant, index) => {
      const palette = sheet.palette.map((colour, entry) => {
        const replacement = asset.variants[variant]![entry];

        return replacement === undefined ? colour : hex(replacement);
      });

      expect(palette).toEqual(index ? sheet.variants[index - 1] : sheet.palette);
    });
  });
});

it('counts from the left on both walls, so that nothing is mirrored', () => {
  const middles = WALLS.map((wall) => {
    const canvas = new WallCanvas(wall, 2);

    // Marks everything right of the middle
    canvas.face(0, 2 * HALF_TILE_WIDTH, 40, 60, (fromLeft) => (fromLeft > HALF_TILE_WIDTH ? INK : TRANSPARENT));

    const { x, width } = canvas.image.bounds()!;

    return x + width / 2 - canvas.image.origin.x;
  });

  // On the left wall, the back corner is on the right
  expect(middles[0]).toBeCloseTo(-HALF_TILE_WIDTH / 2, 0);
  expect(middles[1]).toBeCloseTo(HALF_TILE_WIDTH * 1.5, 0);
});

it('draws a placeholder for both walls', () => {
  const { frames } = drawFixturePlaceholder(drawFixture('window', FIXTURES.window).asset);

  expect(Object.keys(frames)).toEqual(WALLS.map(fixtureFrame));
  expect(frames.right!.height).toBeGreaterThan(HALF_TILE_HEIGHT);
});
