/** A packed 0xAARRGGBB colour. Zero is a transparent pixel. */
export type Colour = number;

/** Tones of one material, from light to dark */
export type Ramp = readonly Colour[];

export const TRANSPARENT: Colour = 0;

export const hex = (value: string): Colour => {
  if (!/^#[0-9a-f]{6}$/i.test(value)) {
    throw new Error(`Not a #rrggbb colour: ${value}`);
  }

  return (0xff000000 | parseInt(value.slice(1), 16)) >>> 0;
};

export const ramp = (...values: string[]): Ramp => values.map(hex);

export const toHex = (colour: Colour): string => `#${(colour & 0xffffff).toString(16).padStart(6, '0')}`;

export const alphaOf = (colour: Colour): number => colour >>> 24;

export const withAlpha = (colour: Colour, alpha: number): Colour =>
  ((Math.round(alpha * 255) << 24) | (colour & 0xffffff)) >>> 0;

/** Moves `from` towards `to`, where 0 is all `from` and 1 is all `to`. Keeps the alpha of `from`. */
export const mix = (from: Colour, to: Colour, amount: number): Colour => {
  const channel = (shift: number): number => {
    const a = (from >>> shift) & 0xff;
    const b = (to >>> shift) & 0xff;

    return Math.round(a + (b - a) * amount) << shift;
  };

  return ((from & 0xff000000) | channel(16) | channel(8) | channel(0)) >>> 0;
};
