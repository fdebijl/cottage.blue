import { mkdir, rm, writeFile } from 'node:fs/promises';

import { FIXTURES } from '../src/fixtures/designs.ts';
import { drawFixture } from '../src/fixtures/sheet.ts';
import { FURNITURE } from '../src/furniture/designs.ts';
import { drawFurniture } from '../src/furniture/sheet.ts';
import type { AssetManifest } from '../src/manifest.ts';
import { encodePng } from '../src/png.ts';
import type { Sheet } from '../src/sheet.ts';

const output = new URL('../assets/', import.meta.url);

/** Draws a set of designs into one folder, and returns what belongs in the manifest */
const build = async <Design, Asset extends { image: string }>(
  folder: string,
  designs: Readonly<Record<string, Design>>,
  draw: (name: string, design: Design) => { asset: Asset; sheet: Sheet }
): Promise<Record<string, Asset>> => {
  await rm(new URL(`${folder}/`, output), { recursive: true, force: true });
  await mkdir(new URL(`${folder}/`, output), { recursive: true });

  const assets = await Promise.all(Object.entries(designs).map(async ([name, design]) => {
    const { asset, sheet } = draw(name, design);

    await writeFile(new URL(`${folder}/${asset.image}`, output), await encodePng(sheet));

    return [name, asset] as const;
  }));

  return Object.fromEntries(assets);
};

const manifest: AssetManifest = {
  furniture: await build('furniture', FURNITURE, drawFurniture),
  fixtures: await build('fixtures', FIXTURES, drawFixture)
};

await writeFile(new URL('manifest.json', output), `${JSON.stringify(manifest, null, 2)}\n`);
