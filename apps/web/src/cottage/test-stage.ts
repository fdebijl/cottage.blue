import { createCatalogue, type AssetManifest } from '@cottage/art';
import manifest from '@cottage/art/assets/manifest.json' with { type: 'json' };
import type { Catalogue, Tile } from '@cottage/core';
import type { MothState, Stage } from '@cottage/render';

export const CATALOGUE: Catalogue = createCatalogue(manifest as unknown as AssetManifest);

/** Remembers what it was told to show, without drawing anything */
export class TestStage {
  readonly moths = new Map<string, MothState>();
  /** The names of moths in the order in which they were drawn, which takes a while for each of them */
  readonly drawn: string[] = [];
  /** The names of moths that reached out */
  readonly interactions: string[] = [];
  marked: Tile | null = null;

  /** Pretends to be a stage, for whoever only uses these parts of it */
  get stage(): Stage {
    const fake: Partial<Stage> = {
      catalogue: CATALOGUE,
      events: {},
      follow: () => undefined,
      highlight: (tile) => {
        this.marked = tile;
      },
      interact: (id) => void this.interactions.push(id),
      removeMoth: (id) => void this.moths.delete(id),
      setMoth: (id, _, state) => {
        this.drawn.push(id);
        this.moths.set(id, state);

        return Promise.resolve();
      },
      setMothState: (id, state) => void this.moths.set(id, state),
      select: () => undefined,
      setCameraMode: () => undefined,
      setDecorating: () => undefined,
      setRoom: () => Promise.resolve()
    };

    return fake as Stage;
  }
}
