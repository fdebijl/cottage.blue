import { alphaOf, TRANSPARENT, type Colour } from './colour.ts';

/** An image of palette indices. Reading it back never goes through a canvas, because browsers may add noise there. */
export interface IndexedImage {
  width: number;
  height: number;
  pixels: Uint8Array;
  palette: Colour[];
}

const SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];
const INDEXED_COLOUR = 3;

const crcTable = Array.from({ length: 256 }, (_, byte) => {
  let value = byte;

  for (let bit = 0; bit < 8; bit++) {
    value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  }

  return value >>> 0;
});

const crc32 = (bytes: Uint8Array): number =>
  (bytes.reduce((crc, byte) => crcTable[(crc ^ byte) & 0xff]! ^ (crc >>> 8), 0xffffffff) ^ 0xffffffff) >>> 0;

const concat = (parts: readonly Uint8Array[]): Uint8Array<ArrayBuffer> => {
  const result = new Uint8Array(parts.reduce((length, part) => length + part.length, 0));
  let offset = 0;

  for (const part of parts) {
    result.set(part, offset);
    offset += part.length;
  }

  return result;
};

const pipe = async (
  bytes: Uint8Array<ArrayBuffer>,
  transform: CompressionStream | DecompressionStream
): Promise<Uint8Array> => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(transform)).arrayBuffer());

const chunk = (type: string, data: Uint8Array): Uint8Array => {
  const body = concat([new TextEncoder().encode(type), data]);
  const result = new Uint8Array(body.length + 8);
  const view = new DataView(result.buffer);

  view.setUint32(0, data.length);
  result.set(body, 4);
  view.setUint32(body.length + 4, crc32(body));

  return result;
};

export const encodePng = async ({ width, height, pixels, palette }: IndexedImage): Promise<Uint8Array> => {
  const header = new Uint8Array(13);
  const view = new DataView(header.buffer);

  view.setUint32(0, width);
  view.setUint32(4, height);
  header[8] = 8;
  header[9] = INDEXED_COLOUR;

  const rows = new Uint8Array((width + 1) * height);

  for (let y = 0; y < height; y++) {
    rows.set(pixels.subarray(y * width, (y + 1) * width), y * (width + 1) + 1);
  }

  return concat([
    Uint8Array.from(SIGNATURE),
    chunk('IHDR', header),
    chunk('PLTE', Uint8Array.from(palette.flatMap((colour) => [colour >>> 16, colour >>> 8, colour].map((c) => c & 0xff)))),
    chunk('tRNS', Uint8Array.from(palette.map(alphaOf))),
    chunk('IDAT', await pipe(rows, new CompressionStream('deflate'))),
    chunk('IEND', new Uint8Array())
  ]);
};

const paeth = (left: number, up: number, corner: number): number => {
  const estimate = left + up - corner;
  const toLeft = Math.abs(estimate - left);
  const toUp = Math.abs(estimate - up);
  const toCorner = Math.abs(estimate - corner);

  if (toLeft <= toUp && toLeft <= toCorner) {
    return left;
  }

  return toUp <= toCorner ? up : corner;
};

const predict = (filter: number, left: number, up: number, corner: number): number => {
  switch (filter) {
    case 0:
      return 0;
    case 1:
      return left;
    case 2:
      return up;
    case 3:
      return (left + up) >> 1;
    case 4:
      return paeth(left, up, corner);
    default:
      throw new Error(`Unknown PNG filter ${filter}`);
  }
};

/** Undoes the filter that PNG editors and optimizers apply to each row */
const unfilter = (rows: Uint8Array, width: number, height: number): Uint8Array => {
  const pixels = new Uint8Array(width * height);

  for (let y = 0; y < height; y++) {
    const filter = rows[y * (width + 1)]!;

    for (let x = 0; x < width; x++) {
      const left = x ? pixels[y * width + x - 1]! : 0;
      const up = y ? pixels[(y - 1) * width + x]! : 0;
      const corner = x && y ? pixels[(y - 1) * width + x - 1]! : 0;

      pixels[y * width + x] = rows[y * (width + 1) + 1 + x]! + predict(filter, left, up, corner);
    }
  }

  return pixels;
};

/** Reads a PNG with a palette and 8 bits per pixel, which is what `encodePng` writes */
export const decodePng = async (bytes: Uint8Array): Promise<IndexedImage> => {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  if (SIGNATURE.some((byte, index) => bytes[index] !== byte)) {
    throw new Error('Not a PNG file');
  }

  const chunks = new Map<string, Uint8Array[]>();

  for (let offset = SIGNATURE.length; offset < bytes.length;) {
    const length = view.getUint32(offset);
    const type = new TextDecoder().decode(bytes.subarray(offset + 4, offset + 8));

    chunks.set(type, [...(chunks.get(type) ?? []), bytes.subarray(offset + 8, offset + 8 + length)]);
    offset += length + 12;
  }

  const header = chunks.get('IHDR')?.[0];
  const colours = chunks.get('PLTE')?.[0];
  const alphas = chunks.get('tRNS')?.[0];

  if (!header || !colours || header[8] !== 8 || header[9] !== INDEXED_COLOUR || header[12] !== 0) {
    throw new Error('Only PNG files with a palette, 8 bits per pixel and no interlacing are supported');
  }

  const headerView = new DataView(header.buffer, header.byteOffset, header.byteLength);
  const width = headerView.getUint32(0);
  const height = headerView.getUint32(4);
  const rows = await pipe(concat(chunks.get('IDAT') ?? []), new DecompressionStream('deflate'));

  const palette = Array.from({ length: colours.length / 3 }, (_, index) => {
    const [red, green, blue] = colours.subarray(index * 3, index * 3 + 3) as unknown as [number, number, number];
    const alpha = alphas?.[index] ?? 255;

    return alpha ? ((alpha << 24) | (red << 16) | (green << 8) | blue) >>> 0 : TRANSPARENT;
  });

  return { width, height, pixels: unfilter(rows, width, height), palette };
};
