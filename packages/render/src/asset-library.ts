import {
  createCatalogue,
  decodePng,
  drawFixturePlaceholder,
  drawPlaceholder,
  hex,
  type AssetManifest,
  type FixtureAsset,
  type FurnitureAsset,
  type Sheet
} from '@cottage/art';
import { lookUp, type Catalogue } from '@cottage/core';

import { SheetTexture } from './textures.ts';

export interface AssetSource {
  manifest: AssetManifest;
  /** Finds the address of an image by its path, such as `furniture/sofa.png` */
  urlOf: (path: string) => string;
}

type Asset = FurnitureAsset | FixtureAsset;

/** A stalled download should not keep anyone out of the room */
const TIMEOUT = 15_000;

const isFurniture = (asset: Asset): asset is FurnitureAsset => 'footprint' in asset;

const pathOf = (asset: Asset): string => `${isFurniture(asset) ? 'furniture' : 'fixtures'}/${asset.image}`;

/** Downloads sprites once, and recolours them once per colour */
export class AssetLibrary {
  readonly catalogue: Catalogue;
  readonly #source: AssetSource;
  readonly #downloads = new Map<string, Promise<Sheet>>();
  readonly #sheets = new Map<string, Sheet>();
  /** Stand in for images that could not be downloaded */
  readonly #placeholders = new Map<string, SheetTexture>();
  readonly #textures = new Map<string, SheetTexture>();

  constructor(source: AssetSource) {
    this.#source = source;
    this.catalogue = createCatalogue(source.manifest);
  }

  /** Returns undefined for furniture this version does not know, which rooms saved elsewhere may contain */
  findFurniture(type: string): FurnitureAsset | undefined {
    return lookUp(this.#source.manifest.furniture, type);
  }

  findFixture(type: string): FixtureAsset | undefined {
    return lookUp(this.#source.manifest.fixtures, type);
  }

  /** Returns the sprites if their image was downloaded before, and null otherwise. Unknown colours get the default. */
  find(asset: Asset, variant: string): SheetTexture | null {
    const path = pathOf(asset);
    const sheet = this.#sheets.get(path);

    if (!sheet) {
      return null;
    }

    const replacements = lookUp(asset.variants, variant) ?? {};
    const key = `${path}/${Object.keys(replacements).length ? variant : ''}`;
    let texture = this.#textures.get(key);

    if (!texture) {
      texture = new SheetTexture(sheet, sheet.palette.map((colour, index) =>
        (replacements[index] === undefined ? colour : hex(replacements[index]))));
      this.#textures.set(key, texture);
    }

    return texture;
  }

  /** Falls back to a plain shape if the image cannot be loaded. The next time, it tries to download the image again. */
  async load(asset: Asset, variant: string): Promise<SheetTexture> {
    const path = pathOf(asset);

    try {
      this.#sheets.set(path, await this.#loadSheet(path, asset));
    } catch (error) {
      console.error(error);

      const placeholder = this.#placeholders.get(path)
        ?? new SheetTexture(isFurniture(asset) ? drawPlaceholder(asset) : drawFixturePlaceholder(asset));

      this.#placeholders.set(path, placeholder);

      return placeholder;
    }

    return this.find(asset, variant)!;
  }

  #loadSheet(path: string, asset: Asset): Promise<Sheet> {
    const known = this.#downloads.get(path);

    if (known) {
      return known;
    }

    const loading = this.#download(path, asset);

    this.#downloads.set(path, loading);
    // A failed download should not stop the next attempt
    loading.catch(() => this.#downloads.delete(path));

    return loading;
  }

  async #download(path: string, asset: Asset): Promise<Sheet> {
    const response = await fetch(this.#source.urlOf(path), { signal: AbortSignal.timeout(TIMEOUT) });

    if (!response.ok) {
      throw new Error(`Could not load ${path}: ${response.status}`);
    }

    return { ...await decodePng(new Uint8Array(await response.arrayBuffer())), variants: [], frames: asset.frames };
  }
}
