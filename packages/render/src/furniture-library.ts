import { decodePng, drawPlaceholder, hex, type AssetManifest, type FurnitureAsset, type Sheet } from '@cottage/art';

import { SheetTexture } from './textures.ts';

export interface FurnitureSource {
  manifest: AssetManifest;
  /** Finds the address of an image in the manifest */
  urlOf: (image: string) => string;
}

/** A stalled download should not keep anyone out of the room */
const TIMEOUT = 15_000;

/** Downloads furniture once, and recolours it once per colour */
export class FurnitureLibrary {
  readonly #source: FurnitureSource;
  readonly #sheets = new Map<string, Promise<Sheet>>();
  readonly #textures = new Map<string, SheetTexture>();

  constructor(source: FurnitureSource) {
    this.#source = source;
  }

  /** Returns undefined for furniture this version does not know, which rooms saved elsewhere may contain */
  find(type: string): FurnitureAsset | undefined {
    const { furniture } = this.#source.manifest;

    return Object.hasOwn(furniture, type) ? furniture[type] : undefined;
  }

  /**
   * Falls back to the default colour if the variant does not exist, and to a plain box if the image cannot be loaded.
   * The next time, it tries to download the image again.
   */
  async load(type: string, asset: FurnitureAsset, variant?: string): Promise<SheetTexture> {
    let sheet: Sheet;

    try {
      sheet = await this.#loadSheet(type, asset);
    } catch (error) {
      console.error(error);

      return new SheetTexture(drawPlaceholder(asset));
    }

    const replacements = variant !== undefined && Object.hasOwn(asset.variants, variant) ? asset.variants[variant]! : {};
    const key = `${type}/${Object.keys(replacements).length ? variant : ''}`;
    let texture = this.#textures.get(key);

    if (!texture) {
      texture = new SheetTexture(sheet, sheet.palette.map((colour, index) =>
        (replacements[index] === undefined ? colour : hex(replacements[index]))));
      this.#textures.set(key, texture);
    }

    return texture;
  }

  #loadSheet(type: string, asset: FurnitureAsset): Promise<Sheet> {
    const known = this.#sheets.get(type);

    if (known) {
      return known;
    }

    const loading = this.#download(asset);

    this.#sheets.set(type, loading);
    // A failed download should not stop the next attempt
    loading.catch(() => this.#sheets.delete(type));

    return loading;
  }

  async #download(asset: FurnitureAsset): Promise<Sheet> {
    const response = await fetch(this.#source.urlOf(asset.image), { signal: AbortSignal.timeout(TIMEOUT) });

    if (!response.ok) {
      throw new Error(`Could not load ${asset.image}: ${response.status}`);
    }

    return { ...await decodePng(new Uint8Array(await response.arrayBuffer())), variants: [], frames: asset.frames };
  }
}
