import { project } from '@cottage/art';
import { STARTER_ROOM, type LiveAction } from '@cottage/core';
import type { Hit } from '@cottage/render';
import { beforeEach, describe, expect, it } from 'vitest';

import { YOU } from './crowd.ts';
import { Player } from './player.ts';
import { CATALOGUE, TestStage } from './test-stage.ts';

let shown: TestStage;
let actions: LiveAction[];
let met: string | null;
let isWalking: boolean;
let isPossible: boolean;
let player: Player;

const hit = (at: Partial<Hit>): Hit => ({ item: null, moth: null, tile: null, point: { x: 0, y: 0 }, ...at });

beforeEach(() => {
  shown = new TestStage();
  actions = [];
  met = null;
  isWalking = false;
  isPossible = true;
  player = new Player({
    stage: shown.stage,
    catalogue: CATALOGUE,
    room: () => STARTER_ROOM,
    act: (action) => {
      actions.push(action);

      return isPossible;
    },
    isWalking: () => isWalking,
    onMeet: (id) => {
      met = id;
    }
  });
});

describe('tapping', () => {
  it('the floor walks there, and marks the tile until the moth arrives', () => {
    player.tap(hit({ tile: { x: 5, y: 5 } }));
    isWalking = true;
    player.tick();
    expect(actions).toEqual([{ type: 'walk', to: { x: 5, y: 5 } }]);
    expect(shown.marked).toEqual({ x: 5, y: 5 });

    isWalking = false;
    player.tick();
    expect(shown.marked).toBeNull();
  });

  it('a place that cannot be reached marks nothing', () => {
    isPossible = false;
    player.tap(hit({ tile: { x: 5, y: 5 } }));

    expect(shown.marked).toBeNull();
  });

  it.each([[4.5, 1], [5.5, 0]])('the sofa at y = %d picks the nearest seat', (y, index) => {
    player.tap(hit({ item: 'sofa', point: project(0.5, y, 18) }));

    expect(actions).toEqual([{ type: 'sit', seat: { item: 'sofa', index } }]);
  });

  it('a lamp touches the table it stands on', () => {
    player.tap(hit({ item: 'lamp' }));
    player.tap(hit({ item: 'window-left' }));

    expect(actions).toEqual([{ type: 'touch', item: 'table' }, { type: 'touch', item: 'window-left' }]);
  });

  it('a moth waves, and tells who it is if it is someone else', () => {
    player.tap(hit({ moth: YOU }));
    expect(met).toBeNull();
    player.tap(hit({ moth: 'b2', tile: { x: 5, y: 5 } }));
    expect(met).toBe('b2');
    expect(actions).toEqual([{ type: 'wave' }, { type: 'wave' }]);
    player.tap(hit({ tile: { x: 5, y: 5 } }));
    expect(met).toBeNull();
  });
});

describe('pointing', () => {
  it('marks free tiles, and names moths', () => {
    player.hover(hit({ tile: { x: 5, y: 5 } }));
    expect(shown.marked).toEqual({ x: 5, y: 5 });
    player.hover(hit({ tile: { x: 0, y: 4 } }));
    expect(shown.marked).toBeNull();
    player.hover(hit({ moth: 'b2', tile: { x: 5, y: 5 } }));
    expect(shown.marked).toBeNull();
    expect(met).toBe('b2');
    player.hover(null);
    expect(met).toBeNull();
  });
});
