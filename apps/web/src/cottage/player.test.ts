import { createCatalogue, type AssetManifest } from '@cottage/art';
import json from '@cottage/art/assets/manifest.json' with { type: 'json' };
import { isSameTile, STARTER_ROOM, tileAt, type FloorItem, type Item, type Room } from '@cottage/core';
import type { Hit, MothState, Stage } from '@cottage/render';
import { beforeEach, describe, expect, it } from 'vitest';

import { Player } from './player.ts';

const manifest = json as unknown as AssetManifest;

const lamp = (x: number, y: number): FloorItem => ({ id: 'lamp', type: 'lamp', variant: 'cream', x, y, rotation: 0 });
const door: Item = { id: 'door', type: 'door', variant: 'barn', wall: 'right', start: 5 };
const sofa: FloorItem = { id: 'sofa', type: 'sofa', variant: 'russet', x: 3, y: 3, rotation: 0 };
const roomWith = (...items: Item[]): Room => ({ ...STARTER_ROOM, items: [door, ...items] });

let state: MothState;
let player: Player;

const start = (room: Room): void => {
  const stage: Partial<Stage> = {
    catalogue: createCatalogue(manifest),
    follow: () => undefined,
    highlight: () => undefined,
    interact: () => undefined,
    setMothState: (_, next) => {
      state = next;
    }
  };

  player = new Player(stage as Stage, manifest, room);
  player.setRoom(room);
};

const tap = (hit: Partial<Hit>): void => player.tap({ item: null, moth: null, tile: null, point: { x: 0, y: 0 }, ...hit });

const pass = (seconds: number): void => {
  for (let time = 0; time < seconds; time += 0.05) {
    player.tick(0.05);
  }
};

const isAt = (x: number, y: number): boolean => isSameTile(tileAt(state.position), { x, y });

beforeEach(() => start(roomWith()));

describe('Player', () => {
  it('starts on the mat, and walks where it is told', () => {
    expect(isAt(5, 0)).toBe(true);
    tap({ tile: { x: 2, y: 4 } });
    pass(5);

    expect(state).toMatchObject({ position: { x: 2.5, y: 4.5 }, isWalking: false });
  });

  it('gets out of the way of new furniture', () => {
    player.setRoom(roomWith(lamp(5, 0)));
    pass(3);

    expect(isAt(5, 0)).toBe(false);
    expect(state.isWalking).toBe(false);
  });

  it('does not walk into furniture that lands on its way', () => {
    player.setRoom(roomWith(lamp(5, 0)));
    player.tick(0.15);

    const { x, y } = tileAt(state.position);

    // Wherever it was heading, the lamp is there now
    for (const [dx, dy] of [[0, 1], [-1, 0], [1, 0], [0, 0]] as const) {
      const tile = { x: x + dx, y: Math.max(0, y + dy) };

      player.setRoom(roomWith(lamp(tile.x, tile.y)));
      pass(3);
      expect(isAt(tile.x, tile.y)).toBe(false);
    }
  });

  it('rides along on its sofa, and stands up where the sofa was once it is gone', () => {
    start(roomWith(sofa));
    tap({ item: 'sofa' });
    pass(5);
    expect(state.seat?.item).toBe('sofa');

    player.setRoom(roomWith({ ...sofa, x: 0, y: 6, rotation: 1 }));
    expect(state.seat?.item).toBe('sofa');

    player.setRoom(roomWith());
    pass(1);
    expect(state.seat).toBeNull();
    expect(tileAt(state.position).x).toBe(0);
  });

  it('walks up to a window and faces the wall', () => {
    start(roomWith({ id: 'window', type: 'window', variant: 'oak', wall: 'left', start: 3 }));
    tap({ item: 'window' });
    pass(5);

    expect(tileAt(state.position).x).toBe(0);
    expect(state.direction).toBe('nw');
  });
});
