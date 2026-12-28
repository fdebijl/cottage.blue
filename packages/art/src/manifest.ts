import type { Catalogue } from '@cottage/core';

import type { FixtureAsset } from './fixtures/sheet.ts';
import type { FurnitureAsset } from './furniture/sheet.ts';
import { FINISHES } from './room/finishes.ts';

/** Everything in `assets`, as written by `npm run art` */
export interface AssetManifest {
  furniture: Readonly<Record<string, FurnitureAsset>>;
  fixtures: Readonly<Record<string, FixtureAsset>>;
}

/** Everything that can be in a room: the drawn items, and the finishes that are painted while the game runs */
export const createCatalogue = ({ furniture, fixtures }: AssetManifest): Catalogue =>
  ({ furniture, fixtures, finishes: FINISHES });
