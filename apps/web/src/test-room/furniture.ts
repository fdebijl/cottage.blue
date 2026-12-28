import type { AssetManifest } from '@cottage/art';
import manifest from '@cottage/art/assets/manifest.json';
import type { FurnitureSource } from '@cottage/render';

const images = import.meta.glob<string>('../../../../packages/art/assets/furniture/*.png', {
  eager: true,
  query: '?url',
  import: 'default'
});

const urls = new Map(Object.entries(images).map(([path, url]) => [path.split('/').at(-1)!, url]));

export const furniture: FurnitureSource = {
  manifest: manifest as AssetManifest,
  urlOf: (image) => urls.get(image) ?? image
};
