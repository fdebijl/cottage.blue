import { deflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';

import { hex, withAlpha } from './colour.ts';
import { decodePng, encodePng } from './png.ts';

const image = {
  width: 3,
  height: 2,
  pixels: Uint8Array.from([0, 1, 2, 2, 1, 0]),
  palette: [0, hex('#4b3429'), withAlpha(hex('#5a3d3a'), 0.35)]
};

describe('png', () => {
  it('reads back what it wrote, including transparency', async () => {
    expect(await decodePng(await encodePng(image))).toEqual(image);
  });

  it.each([
    [0, [0, 1, 2, 2, 1, 0]],
    [1, [0, 1, 1, 2, 255, 255]],
    [2, [0, 1, 2, 2, 0, 254]],
    [3, [0, 1, 2, 2, 0, 255]],
    [4, [0, 1, 1, 2, 255, 254]]
  ])('understands row filter %d', async (filter, filtered) => {
    const encoded = await encodePng(image);
    const text = new TextDecoder('latin1').decode(encoded);
    const start = text.indexOf('IDAT') - 4;
    const data = deflateSync(Uint8Array.from([filter, ...filtered.slice(0, 3), filter, ...filtered.slice(3)]));
    const length = new Uint8Array(4);

    new DataView(length.buffer).setUint32(0, data.length);

    const file = Uint8Array.from([
      ...encoded.subarray(0, start),
      ...length,
      ...encoded.subarray(start + 4, start + 8),
      ...data,
      0, 0, 0, 0,
      ...encoded.subarray(text.indexOf('IEND') - 4)
    ]);

    expect((await decodePng(file)).pixels).toEqual(image.pixels);
  });

  it('refuses other files', async () => {
    await expect(decodePng(new Uint8Array(20))).rejects.toThrow('Not a PNG');
  });
});
