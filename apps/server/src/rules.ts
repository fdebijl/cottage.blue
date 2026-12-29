import { createCatalogue, type AssetManifest } from '@cottage/art';
import manifest from '@cottage/art/assets/manifest.json' with { type: 'json' };
import { OWNS_EVERYTHING, type Rules } from '@cottage/core';

/** What the server holds every room to */
export const RULES: Rules = {
  // JSON turns the numbers of palette entries into text, which TypeScript would like to know about
  catalogue: createCatalogue(manifest as unknown as AssetManifest),
  inventory: OWNS_EVERYTHING
};
