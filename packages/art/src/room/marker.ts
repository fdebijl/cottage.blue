import { withAlpha, type Colour } from '../colour.ts';
import { IsoCanvas } from '../iso-canvas.ts';
import { HALF_TILE_HEIGHT, HALF_TILE_WIDTH } from '../iso.ts';

/** Marks a tile, for example the one that the mouse points at */
export const drawTileMarker = (colour: Colour): IsoCanvas => {
  const canvas = new IsoCanvas(HALF_TILE_WIDTH * 2, HALF_TILE_HEIGHT * 2, { x: HALF_TILE_WIDTH, y: 0 });
  const inset = 0.06;

  canvas.top(inset, 1 - inset, inset, 1 - inset, 0, (x, y) => {
    const fromEdge = Math.min(x, y, 1 - x, 1 - y) - inset;

    return withAlpha(colour, fromEdge < 0.05 ? 0.8 : 0.2);
  });

  return canvas;
};
