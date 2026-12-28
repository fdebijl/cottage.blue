import type { Frame, ScreenPoint, Sheet } from '@cottage/art';

/** A sprite somewhere in the room, for everything that has to look at its pixels */
export interface PlacedSprite {
  sheet: Sheet;
  frame: Frame;
  /** Native position of its upper left corner */
  x: number;
  y: number;
}

export const placeSprite = (sheet: Sheet, name: string, anchor: ScreenPoint): PlacedSprite => {
  const frame = sheet.frames[name];

  if (!frame) {
    throw new Error(`No frame called ${name}`);
  }

  return { sheet, frame, x: Math.round(anchor.x) - frame.anchorX, y: Math.round(anchor.y) - frame.anchorY };
};

/** The palette index at a native pixel, or 0 where the sprite is transparent */
export const indexAt = ({ sheet, frame, x, y }: PlacedSprite, nativeX: number, nativeY: number): number => {
  const column = nativeX - x;
  const row = nativeY - y;

  return column >= 0 && row >= 0 && column < frame.width && row < frame.height
    ? sheet.pixels[(frame.y + row) * sheet.width + frame.x + column]!
    : 0;
};

/** Whether a pixel is on the outermost line of the sprite */
export const isOnOutline = (sprite: PlacedSprite, x: number, y: number): boolean =>
  indexAt(sprite, x, y) !== 0
  && !(indexAt(sprite, x - 1, y) && indexAt(sprite, x + 1, y) && indexAt(sprite, x, y - 1) && indexAt(sprite, x, y + 1));

export const overlaps = (a: PlacedSprite, b: PlacedSprite): boolean =>
  a.x < b.x + b.frame.width && b.x < a.x + a.frame.width && a.y < b.y + b.frame.height && b.y < a.y + a.frame.height;

/** Finds what is visible at a point, by the pixel. Sprites are given from back to front. */
export const findTopmost = <T extends { sprites: readonly PlacedSprite[] }>(
  things: readonly T[],
  point: ScreenPoint
): T | null => {
  const x = Math.floor(point.x);
  const y = Math.floor(point.y);

  return things.findLast(({ sprites }) => sprites.some((sprite) => indexAt(sprite, x, y) !== 0)) ?? null;
};
