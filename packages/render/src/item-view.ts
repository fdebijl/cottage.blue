import { furnitureFrame, hex, project, seatShadowFrame, type Box, type FurnitureAsset } from '@cottage/art';
import { rotateFootprint } from '@cottage/core';
import { Container, Sprite, Texture } from 'pixi.js';

import { isOnOutline, placeSprite, type PlacedSprite } from './placed-sprite.ts';
import type { SceneItem } from './scene-item.ts';
import { createSource, toBytes, type SheetTexture } from './textures.ts';

const HIGHLIGHT = hex('#fff3d6');

export class ItemView {
  readonly item: SceneItem;
  readonly asset: FurnitureAsset;
  readonly texture: SheetTexture;
  /** Holds the piece, the shadows on its seats, whatever is on it, and the parts in front of a sitter, in that order */
  readonly container = new Container();
  /** Things on top of this item, sorted among themselves */
  readonly hosted = new Container({ sortableChildren: true });
  readonly shadow: Sprite;
  readonly box: Box;
  view!: PlacedSprite;
  front: PlacedSprite | null = null;
  readonly #view: Sprite;
  readonly #front: Sprite | null;
  /** By seat. Leaves out seats without a visible shadow. */
  readonly #seatShadows = new Map<number, Sprite>();
  #outline: Sprite | null = null;

  constructor(item: SceneItem, asset: FurnitureAsset, texture: SheetTexture) {
    const { width, depth } = rotateFootprint(asset.footprint, item.rotation);
    const frontName = furnitureFrame(item.rotation, 'front');

    this.item = item;
    this.asset = asset;
    this.texture = texture;
    // Everything on the same surface overlaps in height, so only the footprint decides what is in front
    this.box = { x0: item.x, x1: item.x + width, y0: item.y, y1: item.y + depth, z0: 0, z1: 1 };
    this.shadow = new Sprite(texture.frame(furnitureFrame(item.rotation, 'shadow')));
    this.#view = new Sprite(texture.frame(furnitureFrame(item.rotation, 'view')));
    this.#front = texture.sheet.frames[frontName] ? new Sprite(texture.frame(frontName)) : null;

    asset.seats.forEach((_, seat) => {
      const name = seatShadowFrame(item.rotation, seat);

      if (texture.sheet.frames[name]) {
        this.#seatShadows.set(seat, new Sprite({ texture: texture.frame(name), visible: false }));
      }
    });
    this.container.addChild(this.#view, ...this.#seatShadows.values(), this.hosted);

    if (this.#front) {
      this.#front.visible = false;
      this.container.addChild(this.#front);
    }

    this.place(0);
  }

  /** Puts the item on the floor, or on something `z` pixels high */
  place(z: number): void {
    const { item: { x, y, rotation }, texture: { sheet } } = this;
    const anchor = project(x, y, z);

    const put = (sprite: Sprite, name: string): PlacedSprite => {
      const placed = placeSprite(sheet, name, anchor);

      sprite.position.set(placed.x, placed.y);

      return placed;
    };

    this.view = put(this.#view, furnitureFrame(rotation, 'view'));
    this.front = this.#front && put(this.#front, furnitureFrame(rotation, 'front'));
    put(this.shadow, furnitureFrame(rotation, 'shadow'));
    this.#seatShadows.forEach((sprite, seat) => put(sprite, seatShadowFrame(rotation, seat)));
    this.#outline?.position.set(this.view.x, this.view.y);
  }

  /** Shows the shadows of whoever sits here, and the parts in front of them. Takes the indices of the seats in use. */
  setOccupied(seats: readonly number[]): void {
    this.#seatShadows.forEach((sprite, seat) => {
      sprite.visible = seats.includes(seat);
    });

    if (this.#front) {
      this.#front.visible = seats.length > 0;
    }
  }

  get isOccupied(): boolean {
    return this.#front?.visible ?? false;
  }

  set isHighlighted(value: boolean) {
    if (value === this.isHighlighted) {
      return;
    }

    if (this.#outline) {
      this.#outline.destroy({ texture: true, textureSource: true });
      this.#outline = null;

      return;
    }

    this.#outline = new Sprite(this.#drawOutline(this.view));
    this.#outline.position.set(this.view.x, this.view.y);
    // Below whatever stands or sits on it, because nothing may cover the face of a moth
    this.container.addChildAt(this.#outline, this.container.getChildIndex(this.#view) + 1);
  }

  get isHighlighted(): boolean {
    return this.#outline !== null;
  }

  destroy(): void {
    this.isHighlighted = false;
    this.shadow.destroy();
    // Whoever sits here lives on
    this.hosted.removeChildren();
    this.container.destroy({ children: true });
  }

  #drawOutline(view: PlacedSprite): Texture {
    const { width, height } = view.frame;
    const colours = Array.from({ length: width * height }, (_, index) =>
      (isOnOutline(view, view.x + (index % width), view.y + Math.floor(index / width)) ? HIGHLIGHT : 0));

    return new Texture({ source: createSource(width, height, toBytes(colours)) });
  }
}
