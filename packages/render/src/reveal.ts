import { hex, withAlpha, type Colour } from '@cottage/art';

import { indexAt, isOnOutline, overlaps, type PlacedSprite } from './placed-sprite.ts';

/** How to show something that is hidden: `outline` traces it, `fade` lets it shine through */
export type RevealMode = 'off' | 'outline' | 'fade';

/** Something that is only partly hidden can be recognised without help */
export const HIDDEN_ENOUGH = 0.5;

const INK = hex('#4b3429');
const LIGHT = hex('#fff3d6');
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

/** Alternates between dark and light, so that the line shows up on a moth of any colour */
const traceColour = (x: number, y: number): Colour => ((x + y) & 2 ? INK : LIGHT);

const colourOf = (hidden: HiddenSprite, x: number, y: number, mode: RevealMode): Colour => {
  if (mode === 'fade') {
    return withAlpha(hidden.palette[indexAt(hidden, x, y)]!, FADE);
  }

  return isOnOutline(hidden, x, y) ? traceColour(x, y) : 0;
};

/**
 * Draws what to put on top of `covers` to show the hidden sprites, given from front to back. The result starts at the
 * upper left corner of `area`, and leaves the sprites in `untouched` alone.
 */
export const drawReveal = (
  area: PlacedSprite,
  covers: readonly PlacedSprite[],
  hidden: readonly HiddenSprite[],
  mode: RevealMode,
  output: { width: number; data: Uint32Array },
  untouched: readonly PlacedSprite[] = []
): void => {
  output.data.fill(0);

  for (let row = 0; row < area.frame.height; row++) {
    for (let column = 0; column < area.frame.width; column++) {
      const x = area.x + column;
      const y = area.y + row;

      if (covers.some((cover) => indexAt(cover, x, y)) && !untouched.some((sprite) => indexAt(sprite, x, y))) {
        const thing = hidden.find((sprite) => indexAt(sprite, x, y));

        if (thing) {
          output.data[row * output.width + column] = colourOf(thing, x, y, mode);
        }
      }
    }
  }
};
