import { drawSwatch, fixtureFrame, furnitureFrame, type Colour, type MothLook } from '@cottage/art';
import type { Finish, SurfaceKind } from '@cottage/core';

import type { AssetLibrary } from './asset-library.ts';
import type { Baker } from './baker.ts';
import { toBytes } from './textures.ts';

/** A small drawing for use outside the room, for example on a button. None of its pixels are translucent. */
export interface Picture {
  width: number;
  height: number;
  data: Uint32Array;
}

/** Cuts off the transparent edges */
const trim = ({ width, height, data }: Picture): Picture => {
  let [left, top, right, bottom] = [width, height, -1, -1];

  data.forEach((colour, index) => {
    if (colour) {
      const x = index % width;
      const y = Math.floor(index / width);

      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
  });

  const [columns, rows] = [right - left + 1, bottom - top + 1];

  return {
    width: columns,
    height: rows,
    data: Uint32Array.from({ length: columns * rows }, (_, index) =>
      data[(top + Math.floor(index / columns)) * width + left + (index % columns)]!)
  };
};

export const toImageData = ({ width, height, data }: Picture): ImageData => {
  const bytes = new Uint8ClampedArray(data.length * 4);

  bytes.set(toBytes(data));

  return new ImageData(bytes, width, height);
};

/** Draws whatever a player can choose, with the same sprites as in the room */
export class Pictures {
  readonly #library: AssetLibrary;
  readonly #baker: Baker;
  readonly #moths = new Map<string, Promise<Picture>>();

  constructor(library: AssetLibrary, baker: Baker) {
    this.#library = library;
    this.#baker = baker;
  }

  /** Returns null for something that does not exist */
  async item(type: string, variant: string): Promise<Picture | null> {
    const asset = this.#library.findFurniture(type) ?? this.#library.findFixture(type);

    if (!asset) {
      return null;
    }

    const { sheet, palette } = await this.#library.load(asset, variant);
    const { x, y, width, height } = sheet.frames['footprint' in asset ? furnitureFrame(0, 'view') : fixtureFrame('right')]!;

    return {
      width,
      height,
      data: Uint32Array.from({ length: width * height }, (_, index): Colour =>
        palette[sheet.pixels[(y + Math.floor(index / width)) * sheet.width + x + (index % width)]!]!)
    };
  }

  /** Remembers every moth, because the same one is an option in several places */
  moth(look: MothLook): Promise<Picture> {
    const key = [look.body, look.palette, look.hat, look.held].join();
    let picture = this.#moths.get(key);

    if (!picture) {
      picture = this.#baker.portrait(look).then(trim);
      this.#moths.set(key, picture);
    }

    return picture;
  }

  finish(kind: SurfaceKind, finish: Finish): Picture {
    return drawSwatch(kind, finish);
  }
}
