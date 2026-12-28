import { hex } from '@cottage/art';
import { Sprite, Texture } from 'pixi.js';

import { isOnOutline, type PlacedSprite } from './placed-sprite.ts';
import { createSource, toBytes } from './textures.ts';

const HIGHLIGHT = hex('#fff3d6');

/** A light line on the outer pixels of a sprite. It has its own texture, so destroy that along with it. */
export const createHighlight = (view: PlacedSprite): Sprite => {
  const { width, height } = view.frame;
  const colours = Array.from({ length: width * height }, (_, index) =>
    (isOnOutline(view, view.x + (index % width), view.y + Math.floor(index / width)) ? HIGHLIGHT : 0));
  const sprite = new Sprite(new Texture({ source: createSource(width, height, toBytes(colours)) }));

  sprite.position.set(view.x, view.y);

  return sprite;
};
