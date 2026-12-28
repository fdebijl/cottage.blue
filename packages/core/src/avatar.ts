/** How a moth looks, as names from the wardrobe */
export interface Avatar {
  body: string;
  palette: string;
  hat: string | null;
  held: string | null;
}

/** Everything a moth can look like */
export interface Wardrobe<T extends Avatar = Avatar> {
  bodies: readonly T['body'][];
  palettes: readonly T['palette'][];
  hats: readonly NonNullable<T['hat']>[];
  held: readonly NonNullable<T['held']>[];
}

/** Checks an avatar that comes from a save or from another player */
export const isAvatar = <T extends Avatar>(value: unknown, wardrobe: Wardrobe<T>): value is T => {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const { body, palette, hat, held } = value as Record<keyof Avatar, unknown>;
  const isOneOf = (options: readonly string[], name: unknown): boolean => options.includes(name as string);

  return isOneOf(wardrobe.bodies, body)
    && isOneOf(wardrobe.palettes, palette)
    && (hat === null || isOneOf(wardrobe.hats, hat))
    && (held === null || isOneOf(wardrobe.held, held));
};
