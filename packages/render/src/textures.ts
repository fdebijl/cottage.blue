import { alphaOf, type Colour, type Sheet } from '@cottage/art';
import { BufferImageSource, Rectangle, Texture } from 'pixi.js';

/** Writes colours as the premultiplied RGBA bytes that the GPU blends without rounding errors around edges */
export const toBytes = (colours: ArrayLike<Colour>, bytes = new Uint8Array(colours.length * 4)): Uint8Array => {
  for (let index = 0; index < colours.length; index++) {
    const colour = colours[index]!;
    const alpha = alphaOf(colour);

    bytes[index * 4] = Math.round((((colour >>> 16) & 0xff) * alpha) / 255);
    bytes[index * 4 + 1] = Math.round((((colour >>> 8) & 0xff) * alpha) / 255);
    bytes[index * 4 + 2] = Math.round(((colour & 0xff) * alpha) / 255);
    bytes[index * 4 + 3] = alpha;
  }

  return bytes;
};

export const createSource = (width: number, height: number, bytes: Uint8Array): BufferImageSource =>
  new BufferImageSource({
    resource: bytes,
    width,
    height,
    format: 'rgba8unorm',
    alphaMode: 'premultiplied-alpha',
    scaleMode: 'nearest'
  });

/** A sheet on the GPU, in one of its palettes */
export class SheetTexture {
  readonly sheet: Sheet;
  readonly palette: readonly Colour[];
  readonly #source: BufferImageSource;
  readonly #frames = new Map<string, Texture>();

  constructor(sheet: Sheet, palette: readonly Colour[] = sheet.palette) {
    const entries = new Uint32Array(toBytes(palette).buffer);
    const pixels = new Uint32Array(sheet.pixels.length);

    for (let index = 0; index < pixels.length; index++) {
      pixels[index] = entries[sheet.pixels[index]!]!;
    }

    this.sheet = sheet;
    this.palette = palette;
    this.#source = createSource(sheet.width, sheet.height, new Uint8Array(pixels.buffer));
  }

  frame(name: string): Texture {
    let texture = this.#frames.get(name);

    if (!texture) {
      const { x, y, width, height } = this.sheet.frames[name]!;

      texture = new Texture({ source: this.#source, frame: new Rectangle(x, y, width, height) });
      this.#frames.set(name, texture);
    }

    return texture;
  }

  destroy(): void {
    this.#frames.forEach((texture) => texture.destroy());
    this.#source.destroy();
  }
}
