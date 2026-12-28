import { mkdir, rm, writeFile } from 'node:fs/promises';

import { FURNITURE } from '../src/furniture/designs.ts';
import { drawFurniture, type AssetManifest, type FurnitureAsset } from '../src/furniture/sheet.ts';
import { encodePng } from '../src/png.ts';

const output = new URL('../assets/', import.meta.url);
const furniture: Record<string, FurnitureAsset> = {};

await rm(new URL('furniture/', output), { recursive: true, force: true });
await mkdir(new URL('furniture/', output), { recursive: true });

for (const [name, design] of Object.entries(FURNITURE)) {
  const { asset, sheet } = drawFurniture(name, design);

  furniture[name] = asset;
  await writeFile(new URL(`furniture/${asset.image}`, output), await encodePng(sheet));
}

const manifest: AssetManifest = { furniture };

await writeFile(new URL('manifest.json', output), `${JSON.stringify(manifest, null, 2)}\n`);
