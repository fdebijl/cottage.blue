import { hex, type Sheet } from '@cottage/art';
import { describe, expect, it } from 'vitest';

import { findTopmost, isOnOutline, placeSprite, type PlacedSprite } from './placed-sprite.ts';
import { drawReveal, hiddenShare } from './reveal.ts';

const RED = hex('#b2634b');

/** A sprite from rows of characters, where a dot is transparent */
const sprite = (rows: string[], x = 0, y = 0): PlacedSprite => {
  const width = rows[0]!.length;
  const height = rows.length;
  const frame = { x: 0, y: 0, width, height, anchorX: 0, anchorY: 0 };

  const sheet: Sheet = {
    width,
    height,
    pixels: Uint8Array.from([...rows.join('')].map((key) => Number(key !== '.'))),
    palette: [0, RED],
    variants: [],
    frames: { only: frame }
  };

  return placeSprite(sheet, 'only', { x, y });
};

const SQUARE = ['####', '####', '####', '####'];

describe('findTopmost', () => {
  const back = { name: 'back', sprites: [sprite(SQUARE)] };
  const front = { name: 'front', sprites: [sprite(['..', '.#'], 2, 2)] };

  it('finds the frontmost thing at a pixel', () => {
    expect(findTopmost([back, front], { x: 3.9, y: 3.2 })).toBe(front);
  });

  it('looks through the transparent parts of a sprite', () => {
    expect(findTopmost([back, front], { x: 2.5, y: 2.5 })).toBe(back);
  });

  it('finds nothing next to a sprite', () => {
    expect(findTopmost([back, front], { x: -0.1, y: 0 })).toBeNull();
    expect(findTopmost([back, front], { x: 4, y: 0 })).toBeNull();
  });
});

describe('isOnOutline', () => {
  it('is only true for the outer pixels', () => {
    const square = sprite(SQUARE);

    expect(isOnOutline(square, 0, 0)).toBe(true);
    expect(isOnOutline(square, 1, 1)).toBe(false);
    expect(isOnOutline(square, 5, 5)).toBe(false);
  });
});

describe('hiddenShare', () => {
  const square = sprite(SQUARE);

  it('counts covered pixels once, however many things cover them', () => {
    const half = sprite(['##', '##', '##', '##'], 2, 0);

    expect(hiddenShare(square, [half])).toBe(0.5);
    expect(hiddenShare(square, [half, half])).toBe(0.5);
  });

  it('ignores the transparent parts of what is in front', () => {
    expect(hiddenShare(square, [sprite(['.'], 1, 1)])).toBe(0);
    expect(hiddenShare(square, [])).toBe(0);
  });
});

describe('drawReveal', () => {
  const hidden = { ...sprite(SQUARE), palette: [0, RED] };
  const cover = sprite(['##', '##', '##', '##'], 2, 0);

  const draw = (mode: 'fade' | 'outline'): boolean[] => {
    const output = { width: 4, data: new Uint32Array(16).fill(1) };

    drawReveal(hidden, [cover], [hidden], mode, output);

    return [...output.data].map(Boolean);
  };

  it('fades in every hidden pixel, and nothing else', () => {
    expect(draw('fade')).toEqual([0, 1, 2, 3].flatMap(() => [false, false, true, true]));
  });

  it('leaves other moths in front alone', () => {
    const output = { width: 4, data: new Uint32Array(16) };

    drawReveal(hidden, [cover], [hidden], 'fade', output, [sprite(['#', '#'], 3, 0)]);

    expect([...output.data.subarray(0, 12)].map(Boolean)).toEqual([
      false, false, true, false,
      false, false, true, false,
      false, false, true, true
    ]);
  });

  it('traces only the outer pixels that are hidden', () => {
    expect(draw('outline')).toEqual([
      false, false, true, true,
      false, false, false, true,
      false, false, false, true,
      false, false, true, true
    ]);
  });
});
