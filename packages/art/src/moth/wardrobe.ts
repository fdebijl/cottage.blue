import type { Wardrobe } from '@cottage/core';

import { MOTH_BODIES, type MothBodyName } from './bodies.ts';
import { HELD_ITEMS, type HeldItem, type MothLook } from './draw.ts';
import { HATS, type HatName } from './hats.ts';
import { MOTH_PALETTES, type MothPaletteName } from './palettes.ts';

/** Every choice a player has for their moth */
export const WARDROBE: Wardrobe<MothLook> = {
  bodies: Object.keys(MOTH_BODIES) as MothBodyName[],
  palettes: Object.keys(MOTH_PALETTES) as MothPaletteName[],
  hats: Object.keys(HATS) as HatName[],
  held: Object.keys(HELD_ITEMS) as HeldItem[]
};
