import { fixtureFrame, project } from '@cottage/art';
import type { WallItem } from '@cottage/core';
import { Container, Sprite } from 'pixi.js';

import { createHighlight } from './highlight.ts';
import { placeSprite, type PlacedSprite } from './placed-sprite.ts';
import type { SheetTexture } from './textures.ts';

/** A window, a door or something that hangs on the wall. Always behind everything that stands on the floor. */
export class FixtureView {
  readonly item: WallItem;
  readonly texture: SheetTexture;
  readonly container = new Container();
  readonly view: PlacedSprite;
  #highlight: Sprite | null = null;

  constructor(item: WallItem, texture: SheetTexture) {
    const { wall, start } = item;
    const frame = fixtureFrame(wall);
    const sprite = new Sprite(texture.frame(frame));

    this.item = item;
    this.texture = texture;
    this.view = placeSprite(texture.sheet, frame, wall === 'left' ? project(0, start) : project(start, 0));
    sprite.position.set(this.view.x, this.view.y);
    this.container.addChild(sprite);
  }

  set isHighlighted(value: boolean) {
    if (value === (this.#highlight !== null)) {
      return;
    }

    if (this.#highlight) {
      this.#highlight.destroy({ texture: true, textureSource: true });
      this.#highlight = null;
    } else {
      this.#highlight = createHighlight(this.view);
      this.container.addChild(this.#highlight);
    }
  }

  destroy(): void {
    this.isHighlighted = false;
    this.container.destroy({ children: true });
  }
}
