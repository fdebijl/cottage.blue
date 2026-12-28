import { isAvatar, OWNS_EVERYTHING, restoreRoom, STARTER_ROOM, SURFACES, type Surface } from '@cottage/core';
import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';

import { createCatalogue, type AssetManifest } from './manifest.ts';
import { WARDROBE } from './moth/wardrobe.ts';

const manifest = JSON.parse(await readFile(new URL('../assets/manifest.json', import.meta.url), 'utf8')) as AssetManifest;
const catalogue = createCatalogue(manifest);

describe('the catalogue', () => {
  it('uses every name once, because the inventory counts by name', () => {
    const { furniture, fixtures, finishes } = catalogue;
    const names = [furniture, fixtures, ...Object.values(finishes)].flatMap((types) => Object.keys(types));

    expect(new Set(names).size).toBe(names.length);
  });

  it('allows everything in the starter room', () => {
    const restored = restoreRoom(STARTER_ROOM, STARTER_ROOM.finishes, { catalogue, inventory: OWNS_EVERYTHING });

    expect(restored).toMatchObject({ lost: 0, room: { finishes: STARTER_ROOM.finishes } });
    expect(new Set(restored!.room.items)).toEqual(new Set(STARTER_ROOM.items));
  });

  it('knows the finishes of the starter room', () => {
    for (const surface of Object.keys(SURFACES) as Surface[]) {
      const { type, variant } = STARTER_ROOM.finishes[surface];

      expect(catalogue.finishes[SURFACES[surface]][type]?.variants).toHaveProperty(variant);
    }
  });
});

it('has a wardrobe that agrees with the avatars it makes', () => {
  expect(isAvatar({ body: 'luna', palette: 'sage', hat: 'toadstool', held: 'mug' }, WARDROBE)).toBe(true);
  expect(isAvatar({ body: 'luna', palette: 'sage', hat: 'crown', held: null }, WARDROBE)).toBe(false);
});
