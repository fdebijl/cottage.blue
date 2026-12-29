import { createCatalogue, project, type AssetManifest } from '@cottage/art';
import manifest from '@cottage/art/assets/manifest.json' with { type: 'json' };
import {
  applyCommand,
  findItem,
  isRefused,
  OWNS_EVERYTHING,
  spotOf,
  STARTER_ROOM,
  type Command,
  type Room
} from '@cottage/core';
import type { Hit, Stage } from '@cottage/render';
import { beforeEach, describe, expect, it } from 'vitest';

import { Decorator } from './decorator.ts';

const rules = { catalogue: createCatalogue(manifest as unknown as AssetManifest), inventory: OWNS_EVERYTHING };

let room: Room;
let shown: Room;
let selection: { id: string; isBlocked: boolean } | null;
let commands: Command[];
let refusals: string[];
let isConnected: boolean;
let decorator: Decorator;

beforeEach(() => {
  room = STARTER_ROOM;
  shown = room;
  selection = null;
  commands = [];
  refusals = [];
  isConnected = true;

  const stage: Partial<Stage> = {
    centre: { x: 4, y: 4 },
    highlight: () => undefined,
    lookAt: () => undefined,
    select: (next) => {
      selection = next;
    },
    setRoom: (next) => {
      shown = next;

      return Promise.resolve();
    }
  };

  decorator = new Decorator({
    stage: stage as Stage,
    rules,
    room: () => room,
    run: (command) => {
      if (!isConnected) {
        return false;
      }

      const result = applyCommand(room, command, rules);

      if (isRefused(result)) {
        refusals.push(result.refusal);

        return false;
      }

      commands.push(command);
      room = result.room;
      shown = room;

      return true;
    },
    refuse: (reason) => refusals.push(reason),
    onSelect: () => undefined
  });
});

const spotIn = (where: Room, id: string) => spotOf(findItem(where, id)!);

const hit = (item: string | null, x: number, y: number, z = 0): Hit =>
  ({ item, moth: null, tile: null, point: project(x, y, z) });

/** Drags with the mouse between two points in the room */
const drag = (id: string, from: [number, number, number?], to: [number, number, number?], isDropped = true): void => {
  expect(decorator.startDrag(hit(id, ...from), true)).toBe(true);
  decorator.drag(project(...to));

  if (isDropped) {
    decorator.endDrag(true);
  }
};

describe('dragging furniture', () => {
  it('moves it by whole tiles, however it is held', () => {
    drag('sofa', [0.3, 5.8, 30], [4.4, 5.9, 30]);

    expect(spotIn(room, 'sofa')).toEqual({ x: 4, y: 4, rotation: 3 });
  });

  it('shows it where it is held, but only moves it once it is dropped', () => {
    drag('sofa', [1, 5], [5, 5], false);

    expect(spotIn(shown, 'sofa')).toEqual({ x: 4, y: 4, rotation: 3 });
    expect(commands).toEqual([]);

    decorator.endDrag(true);
    expect(commands).toHaveLength(1);
  });

  it('puts it back if it does not fit, and says why', () => {
    drag('sofa', [1, 5], [3, 5], false);
    expect(selection).toEqual({ id: 'sofa', isBlocked: true });

    decorator.endDrag(true);
    expect(shown).toBe(room);
    expect(selection).toEqual({ id: 'sofa', isBlocked: false });
    expect(refusals).toEqual(['occupied']);
  });

  it('puts it back without a word if the drag is interrupted', () => {
    drag('sofa', [1, 5], [5, 5], false);
    decorator.endDrag(false);

    expect(shown).toBe(room);
    expect(refusals).toEqual([]);
  });

  it('puts it back if the connection is lost in the meantime', () => {
    drag('sofa', [1, 5], [5, 5], false);
    isConnected = false;
    decorator.endDrag(true);

    expect(shown).toBe(room);
    expect(spotIn(room, 'sofa')).toEqual({ x: 0, y: 4, rotation: 3 });
  });

  it('keeps it in the room, however far the pointer goes', () => {
    drag('sofa', [1, 5], [40, 30]);

    expect(spotIn(room, 'sofa')).toEqual({ x: 7, y: 6, rotation: 3 });
  });

  it('puts a lamp on the table under it, and on the floor next to it', () => {
    drag('lamp', [2.5, 5.5, 20], [5.5, 5.5]);
    expect(spotIn(room, 'lamp')).toEqual({ x: 5, y: 5, rotation: 3 });

    drag('lamp', [5.5, 5.5], [2.5, 4.5, 20]);
    expect(spotIn(room, 'lamp')).toEqual({ x: 2, y: 4, rotation: 3, on: 'table' });
  });
});

describe('dragging something on a wall', () => {
  it('slides along its wall, and jumps to the other one past the corner', () => {
    drag('window-left', [0, 4.5, 60], [0, 1.4, 60]);
    expect(spotIn(room, 'window-left')).toEqual({ wall: 'left', start: 0 });

    drag('door', [6, 0, 60], [0, 7, 60]);
    expect(spotIn(room, 'door')).toEqual({ wall: 'left', start: 6 });
  });

  it('only looks sideways, so it stays on the wall while the pointer is over the floor', () => {
    drag('window-left', [0, 4.5, 60], [2, 3.5, 0], false);

    expect(spotIn(shown, 'window-left')).toEqual({ wall: 'left', start: 0 });
  });
});

describe('dragging with a finger', () => {
  it('leaves an item alone until it is selected, so that a full room can still scroll', () => {
    expect(decorator.startDrag(hit('sofa', 1, 5), false)).toBe(false);

    decorator.tap(hit('sofa', 1, 5));
    expect(decorator.startDrag(hit('sofa', 1, 5), false)).toBe(true);
  });

  it('can hold a table by the lamp on it', () => {
    decorator.tap(hit('table', 2.5, 4.5));
    expect(decorator.startDrag(hit('lamp', 2.5, 5.5, 20), false)).toBe(true);

    decorator.drag(project(4.5, 5.5, 20));
    decorator.endDrag(true);
    expect(spotIn(room, 'table')).toEqual({ x: 4, y: 4, rotation: 3 });
    expect(spotIn(room, 'lamp')).toEqual({ x: 4, y: 5, rotation: 3, on: 'table' });
  });
});

describe('keys', () => {
  it.each([
    ['ArrowRight', { x: 1, y: 6 }],
    ['ArrowLeft', { x: 0, y: 6 }],
    ['ArrowUp', { x: 0, y: 5 }],
    ['ArrowDown', { x: 0, y: 7 }]
  ])('%s moves furniture in that direction', (key, tile) => {
    room = { ...STARTER_ROOM, items: [{ id: 'lamp', type: 'lamp', variant: 'cream', x: 0, y: 6, rotation: 0 }] };
    decorator.select('lamp');
    decorator.press(key);

    expect(spotIn(room, 'lamp')).toEqual({ ...tile, rotation: 0 });
  });

  it.each([['left', 'ArrowLeft', 4], ['left', 'ArrowRight', 2], ['right', 'ArrowLeft', 2], ['right', 'ArrowRight', 4]] as const)(
    'on the %s wall, %s follows the screen',
    (wall, key, start) => {
      room = { ...STARTER_ROOM, items: [{ id: 'picture', type: 'portrait', variant: 'oak', wall, start: 3 }] };
      decorator.select('picture');
      decorator.press(key);

      expect(spotIn(room, 'picture')).toEqual({ wall, start });
    }
  );

  it('leaves keys alone while nothing is selected', () => {
    expect(['Delete', 'r', 'ArrowUp', 'Escape'].map((key) => decorator.press(key))).toEqual([false, false, false, false]);
  });

  it('puts back what is being dragged with Escape, and lets go of it the second time', () => {
    drag('sofa', [1, 5], [5, 5], false);
    decorator.press('Escape');
    expect(shown).toBe(room);
    expect(selection?.id).toBe('sofa');

    decorator.press('Escape');
    expect(selection).toBeNull();
  });
});

describe('adding and removing', () => {
  it('selects what was added', () => {
    decorator.add('sofa');

    expect(room.items).toHaveLength(STARTER_ROOM.items.length + 1);
    expect(selection?.id).toBe(room.items.at(-1)!.id);
  });

  it('goes past everything of one type, without needing a pointer', () => {
    decorator.add('sofa');

    const added = selection!.id;

    decorator.selectNext('sofa');
    expect(selection?.id).toBe('sofa');
    decorator.selectNext('sofa');
    expect(selection?.id).toBe(added);
    decorator.selectNext('wreath');
    expect(selection?.id).toBe(added);
  });

  it('says so when the room is full', () => {
    while (!refusals.length) {
      decorator.add('bookshelf');
    }

    expect(refusals).toEqual(['no-space']);
  });

  it('keeps the last door selected, because it stays', () => {
    decorator.select('door');
    decorator.putAway();

    expect(refusals).toEqual(['last-door']);
    expect(selection?.id).toBe('door');
  });
});
