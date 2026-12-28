import type { AssetManifest } from '@cottage/art';
import manifest from '@cottage/art/assets/manifest.json';
import type { AssetSource } from '@cottage/render';

const images = import.meta.glob<string>('../../../../packages/art/assets/*/*.png', {
  eager: true,
  query: '?url',
  import: 'default'
});

const urls = new Map(Object.entries(images).map(([path, url]) => [path.split('/').slice(-2).join('/'), url]));

export const assets: AssetSource = {
  // JSON turns the numbers of palette entries into text, which TypeScript would like to know about
  manifest: manifest as unknown as AssetManifest,
  urlOf: (path) => urls.get(path) ?? path
};
