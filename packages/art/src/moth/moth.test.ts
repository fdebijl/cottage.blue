import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';

import { DIRECTIONS } from '../direction.ts';
import { MOTH_BODIES, type MothBodyName } from './bodies.ts';
import { drawMoth, MOTH_ANCHOR, MOTH_HEIGHT, MOTH_WIDTH, type HeldItem, type MothLook } from './draw.ts';
import { MOTH_POSES } from './poses.ts';
import { bakeMoth } from './sheet.ts';

const BODIES = Object.keys(MOTH_BODIES) as MothBodyName[];
const DESIGNED_WITH: Record<MothBodyName, HeldItem> = { luna: 'mug', pip: 'strawberry', atlas: 'mug' };

const lookOf = (body: MothBodyName, extras: Partial<MothLook> = {}): MothLook =>
  ({ body, palette: MOTH_BODIES[body].palette, hat: null, held: null, ...extras });

/** Reads one of the approved sprites: RGBA, with a single data chunk and unfiltered rows */
const readSprite = (name: string): Uint32Array => {
  const file = readFileSync(new URL(`../../../../docs/design/round-6/sprites/${name}.png`, import.meta.url));
  const start = file.indexOf('IDAT');
  const rows = inflateSync(file.subarray(start + 4, start + 4 + file.readUInt32BE(start - 4)));
  const stride = MOTH_WIDTH * 4 + 1;

  return Uint32Array.from({ length: MOTH_WIDTH * MOTH_HEIGHT }, (_, index) => {
    const offset = Math.floor(index / MOTH_WIDTH) * stride + 1 + (index % MOTH_WIDTH) * 4;
    const [red, green, blue, alpha] = rows.subarray(offset, offset + 4) as unknown as [number, number, number, number];

    return alpha ? ((alpha << 24) | (red << 16) | (green << 8) | blue) >>> 0 : 0;
  });
};

describe('drawMoth', () => {
  describe.each(BODIES)('%s', (body) => {
    it.each(DIRECTIONS.map((direction, turn) => ({ direction, turn })))(
      'matches the approved sprite facing $direction',
      ({ direction, turn }) => {
        const drawn = drawMoth(lookOf(body, { held: DESIGNED_WITH[body] }), turn * 45);

        // Comparing typed arrays with toEqual is slow, and its diff would be unreadable
        expect(readSprite(`${body}-${direction}`).findIndex((colour, index) => colour !== drawn.data[index])).toBe(-1);
      }
    );

    it('fits its canvas in every pose, wearing everything', () => {
      for (const [animation, poses] of Object.entries(MOTH_POSES)) {
        for (const pose of poses) {
          for (let turn = 0; turn < DIRECTIONS.length; turn++) {
            const bounds = drawMoth(lookOf(body, { hat: 'toadstool', held: 'mug' }), turn * 45, pose).bounds()!;

            // Anything on the edge may have been cut off
            expect(bounds.x, animation).toBeGreaterThan(0);
            expect(bounds.y, animation).toBeGreaterThan(0);
            expect(bounds.x + bounds.width, animation).toBeLessThan(MOTH_WIDTH);
            expect(bounds.y + bounds.height, animation).toBeLessThan(MOTH_HEIGHT);
          }
        }
      }
    });

    it('visibly reaches out in every direction', () => {
      const reaching = MOTH_POSES.interact[2];

      DIRECTIONS.forEach((direction, turn) => {
        const tucked = drawMoth(lookOf(body), turn * 45, { ...reaching, reach: 0 });
        const { data } = drawMoth(lookOf(body), turn * 45, reaching);

        expect(data.filter((colour, index) => colour !== tucked.data[index]).length, direction).toBeGreaterThan(25);
      });
    });

    it('wears its hat in every direction without covering its eyes', () => {
      const eye = 0xff3f2c48;

      for (let turn = 0; turn < DIRECTIONS.length; turn++) {
        const bare = drawMoth(lookOf(body), turn * 45);
        const dressed = drawMoth(lookOf(body, { hat: 'toadstool' }), turn * 45);
        const changed = bare.data.reduce((count, colour, index) => count + Number(colour !== dressed.data[index]), 0);

        expect(changed).toBeGreaterThan(150);

        // Rows from the middle of the eye down
        const middle = Math.ceil(MOTH_BODIES[body].head.y + 1) * MOTH_WIDTH;
        const eyePixels = (data: Uint32Array) => data.subarray(middle).filter((colour) => colour === eye).length;

        expect(eyePixels(dressed.data)).toBe(eyePixels(bare.data));
      }
    });
  });
});

describe('bakeMoth', () => {
  const sheet = bakeMoth(lookOf('atlas', { hat: 'toadstool' }));

  it('holds 10 frames in 8 directions, and a shadow', () => {
    expect(Object.keys(sheet.frames)).toHaveLength(81);
    expect(sheet.frames).toHaveProperty('walk-3-nw');
  });

  it('fits in a texture that every phone supports', () => {
    expect(sheet.width).toBeLessThanOrEqual(2048);
    expect(sheet.height).toBeLessThanOrEqual(2048);
  });

  it('keeps every pixel of a sprite, relative to its anchor', () => {
    const frame = sheet.frames['walk-1-se']!;
    const drawn = drawMoth(lookOf('atlas', { hat: 'toadstool' }), 45, MOTH_POSES.walk[1]);
    const left = MOTH_ANCHOR.x - frame.anchorX;
    const top = MOTH_ANCHOR.y - frame.anchorY;
    let mismatches = 0;

    for (let y = 0; y < frame.height; y++) {
      for (let x = 0; x < frame.width; x++) {
        const colour = sheet.palette[sheet.pixels[(frame.y + y) * sheet.width + frame.x + x]!];

        mismatches += Number(colour !== drawn.get(left + x, top + y));
      }
    }

    expect(mismatches).toBe(0);
  });
});
