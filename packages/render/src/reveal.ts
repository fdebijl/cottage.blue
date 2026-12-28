import { withAlpha, type Colour } from '@cottage/art';

import { indexAt, overlaps, type PlacedSprite } from './placed-sprite.ts';

/** Something that is only partly hidden can be recognised without help */
export const HIDDEN_ENOUGH = 0.5;

const FADE = 0.6;

/** A hidden thing in the palette it is drawn with */
export interface HiddenSprite extends PlacedSprite {
  palette: readonly Colour[];
}

/** How much of a sprite is covered by the others, from 0 to 1 */
export const hiddenShare = (sprite: PlacedSprite, covers: readonly PlacedSprite[]): number => {
  const nearby = covers.filter((cover) => overlaps(sprite, cover));

  if (!nearby.length) {
    return 0;
  }

  let total = 0;
  let hidden = 0;

  for (let y = sprite.y; y < sprite.y + sprite.frame.height; y++) {
    for (let x = sprite.x; x < sprite.x + sprite.frame.width; x++) {
      if (indexAt(sprite, x, y)) {
        total++;
        hidden += Number(nearby.some((cover) => indexAt(cover, x, y)));
      }
    }
  }

  return hidden / total;
};

/**
 * Draws the hidden parts of a sprite, to put on top of `covers`. The result starts at the upper left corner of the
 * sprite, and leaves the sprites in `untouched` alone.
 */
export const drawReveal = (
  hidden: HiddenSprite,
  covers: readonly PlacedSprite[],
  output: { width: number; data: Uint32Array },
  untouched: readonly PlacedSprite[] = []
): void => {
  const { frame: { width, height }, palette } = hidden;

  output.data.fill(0);

  for (let row = 0; row < height; row++) {
    for (let column = 0; column < width; column++) {
      const x = hidden.x + column;
      const y = hidden.y + row;
      const index = indexAt(hidden, x, y);

      if (index && covers.some((cover) => indexAt(cover, x, y)) && !untouched.some((sprite) => indexAt(sprite, x, y))) {
        output.data[row * output.width + column] = withAlpha(palette[index]!, FADE);
      }
    }
  }
};
