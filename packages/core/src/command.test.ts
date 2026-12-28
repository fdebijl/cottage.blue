import { describe, expect, it } from 'vitest';

import { applyCommand, checkSpot, isRefused, type Command, type Edit, type Rules } from './command.ts';
import { isInRoom } from './grid.ts';
import { findStep } from './placement.ts';
import {
  blockedTiles,
  doorTiles,
  spotOf,
  tilesOf,
  type FloorItem,
  type Item,
  type Room,
  type Surface
} from './room.ts';
import type { Rotation } from './rotation.ts';
import { CATALOGUE, onFloor, onWall, roomWith, RULES } from './test-rules.ts';

const apply = (room: Room, command: Command, rules: Rules = RULES): Edit => {
  const result = applyCommand(room, command, rules);

  if (isRefused(result)) {
    throw new Error(`Refused: ${result.refusal}`);
  }

  return result;
};

const refusalOf = (room: Room, command: Command, rules: Rules = RULES) => {
  const result = applyCommand(room, command, rules);

  return isRefused(result) ? result.refusal : null;
};

const refusalOfItem = (room: Room, item: Item) => refusalOf(room, { type: 'place', item });

/** Items in a fixed order, because undoing a removal puts them at the end */
const sorted = (room: Room): Room => ({ ...room, items: room.items.toSorted((a, b) => a.id.localeCompare(b.id)) });

/** Checks that a command can be undone, and returns the room it leads to */
const applyAndUndo = (room: Room, command: Command): Room => {
  const { room: after, undo } = apply(room, command);

  expect(sorted(apply(after, undo).room)).toEqual(sorted(room));

  return after;
};

describe('placing furniture', () => {
  it('adds the item', () => {
    const sofa = onFloor('sofa', 1, 2);

    expect(applyAndUndo(roomWith(), { type: 'place', item: sofa }).items).toEqual([sofa]);
  });

  it.each([
    ['past the right edge', onFloor('sofa', 5, 0)],
    ['past the front edge once it is turned', onFloor('sofa', 0, 4, { rotation: 1 })],
    ['before the walls', onFloor('lamp', -1, 0)],
    ['between tiles', onFloor('lamp', 0.5, 0)],
    ['nowhere', onFloor('lamp', Number.NaN, 0)],
    ['at an angle', onFloor('lamp', 0, 0, { rotation: 0.5 as Rotation })]
  ])('refuses furniture %s', (_, item) => {
    expect(refusalOfItem(roomWith(), item)).toBe('outside');
  });

  it('refuses tiles that are taken, also partly', () => {
    const room = roomWith(onFloor('sofa', 1, 1));

    expect(refusalOfItem(room, onFloor('table', 2, 1))).toBe('occupied');
    expect(refusalOfItem(room, onFloor('table', 2, 0, { rotation: 1 }))).toBe('occupied');
    expect(refusalOfItem(room, onFloor('table', 3, 1))).toBeNull();
  });

  it('refuses types and colours that do not exist, also if JavaScript thinks they do', () => {
    expect(refusalOfItem(roomWith(), onFloor('throne', 0, 0))).toBe('unknown-type');
    expect(refusalOfItem(roomWith(), onFloor('constructor', 0, 0))).toBe('unknown-type');
    expect(refusalOfItem(roomWith(), onFloor('sofa', 0, 0, { variant: 'neon' }))).toBe('unknown-variant');
    expect(refusalOfItem(roomWith(), onFloor('sofa', 0, 0, { variant: 'toString' }))).toBe('unknown-variant');
  });

  it('refuses an id that is in use', () => {
    expect(refusalOfItem(roomWith(onFloor('sofa', 0, 0)), onFloor('sofa', 0, 3))).toBe('duplicate-item');
  });

  it('refuses furniture on a wall, and windows on the floor', () => {
    expect(refusalOfItem(roomWith(), onWall('sofa', 'left', 0))).toBe('wrong-place');
    expect(refusalOfItem(roomWith(), onFloor('window', 0, 0))).toBe('wrong-place');
  });

  it('counts what is already placed against what the player owns', () => {
    const rules = { ...RULES, inventory: { countOf: (type: string) => (type === 'sofa' ? 2 : 0) } };
    const room = roomWith(onFloor('sofa', 0, 0));
    const place = (item: Item): Command => ({ type: 'place', item });

    const { room: full } = apply(room, place(onFloor('sofa', 0, 1, { id: 'second' })), rules);

    expect(refusalOf(full, place(onFloor('sofa', 0, 2, { id: 'third' })), rules)).toBe('not-owned');
    expect(refusalOf(room, place(onFloor('lamp', 0, 2)), rules)).toBe('not-owned');
  });
});

describe('standing on furniture', () => {
  const table = onFloor('table', 1, 1);
  const lamp = onFloor('lamp', 2, 1, { on: 'table' });

  it('lets small furniture stand on a table', () => {
    expect(applyAndUndo(roomWith(table), { type: 'place', item: lamp }).items).toContainEqual(lamp);
  });

  it.each([
    ['next to the table', { ...lamp, x: 3 }],
    ['on something that does not exist', { ...lamp, on: 'ghost' }],
    ['on itself', { ...lamp, on: 'lamp' }],
    ['if it is not small', onFloor('sofa', 1, 1, { on: 'table' })]
  ])('refuses it %s', (_, item) => {
    expect(refusalOfItem(roomWith(table), item)).toBe('wrong-place');
  });

  it('refuses to use a sofa as a table, or a lamp as a stand', () => {
    expect(refusalOfItem(roomWith(onFloor('sofa', 1, 1)), { ...lamp, on: 'sofa' })).toBe('wrong-place');
    expect(refusalOfItem(roomWith(table, lamp), { ...lamp, id: 'second', on: 'lamp' })).toBe('wrong-place');
  });

  it('only collides with what else is on the table', () => {
    const room = roomWith(table, lamp);

    expect(refusalOfItem(room, { ...lamp, id: 'second' })).toBe('occupied');
    expect(refusalOfItem(room, { ...lamp, id: 'second', x: 1 })).toBeNull();
    expect(refusalOfItem(room, onFloor('lamp', 1, 1, { id: 'second' }))).toBe('occupied');
  });

  it('moves along with the table', () => {
    const { items } = applyAndUndo(roomWith(table, lamp), { type: 'move', id: 'table', to: { x: 3, y: 2, rotation: 0 } });

    expect(items).toEqual([{ ...table, x: 3, y: 2 }, { ...lamp, x: 4, y: 2 }]);
  });

  it.each([
    [1, { x: 1, y: 2 }],
    [2, { x: 1, y: 1 }],
    [3, { x: 1, y: 1 }]
  ] as const)('turns along with the table by %i quarters', (rotation, tile) => {
    const { items } = applyAndUndo(roomWith(table, lamp), { type: 'move', id: 'table', to: { x: 1, y: 1, rotation } });

    expect(items[1]).toEqual({ ...lamp, ...tile, rotation });
  });

  it('disappears along with the table, and comes back with it', () => {
    expect(applyAndUndo(roomWith(table, lamp), { type: 'remove', id: 'table' }).items).toEqual([]);
  });

  it('forgets the table when it moves to the floor', () => {
    const { items } = applyAndUndo(roomWith(table, lamp), { type: 'move', id: 'lamp', to: { x: 0, y: 0, rotation: 0 } });

    expect(items[1]).toEqual(onFloor('lamp', 0, 0));
  });
});

describe('walls', () => {
  it('measures the left wall by the depth of the room, and the right wall by its width', () => {
    expect(refusalOfItem(roomWith(), onWall('window', 'left', 3))).toBeNull();
    expect(refusalOfItem(roomWith(), onWall('window', 'left', 4))).toBe('outside');
    expect(refusalOfItem(roomWith(), onWall('window', 'right', 4))).toBeNull();
    expect(refusalOfItem(roomWith(), onWall('window', 'right', 5))).toBe('outside');
    expect(refusalOfItem(roomWith(), onWall('window', 'right', -1))).toBe('outside');
    expect(refusalOfItem(roomWith(), onWall('window', 'right', 0.5))).toBe('outside');
    expect(refusalOfItem(roomWith(), onWall('window', 'front' as 'left', 0))).toBe('outside');
  });

  it('holds one thing per tile', () => {
    const room = roomWith(onWall('window', 'left', 1));

    expect(refusalOfItem(room, onWall('picture', 'left', 2))).toBe('occupied');
    expect(refusalOfItem(room, onWall('picture', 'left', 3))).toBeNull();
    expect(refusalOfItem(room, onWall('picture', 'right', 2))).toBeNull();
  });

  it('lets a window move to the other wall', () => {
    const { items } = applyAndUndo(
      roomWith(onWall('window', 'left', 1)),
      { type: 'move', id: 'window', to: { wall: 'right', start: 4 } }
    );

    expect(items).toEqual([onWall('window', 'right', 4)]);
  });

  it('does not let furniture climb the walls', () => {
    const room = roomWith(onFloor('sofa', 0, 0), onWall('window', 'left', 1));

    expect(refusalOf(room, { type: 'move', id: 'sofa', to: { wall: 'left', start: 0 } })).toBe('wrong-place');
    expect(refusalOf(room, { type: 'move', id: 'window', to: { x: 3, y: 3, rotation: 0 } })).toBe('wrong-place');
  });
});

describe('doors', () => {
  const room = roomWith(onWall('door', 'right', 2));

  it('keeps the tiles in front of a door free, but only those', () => {
    expect(refusalOfItem(room, onFloor('sofa', 1, 0))).toBe('blocks-door');
    expect(refusalOfItem(room, onFloor('sofa', 2, 1))).toBeNull();
    expect(refusalOfItem(room, onFloor('sofa', 4, 0))).toBeNull();
  });

  it('does not let a door move behind furniture', () => {
    const furnished = roomWith(...room.items, onFloor('sofa', 4, 0));

    expect(refusalOf(furnished, { type: 'move', id: 'door', to: { wall: 'right', start: 4 } })).toBe('blocks-door');
    expect(refusalOf(furnished, { type: 'move', id: 'door', to: { wall: 'left', start: 2 } })).toBeNull();
  });

  it('does not take away the last door', () => {
    expect(refusalOf(room, { type: 'remove', id: 'door' })).toBe('last-door');

    const withTwo = roomWith(...room.items, onWall('door', 'left', 2, { id: 'second' }));

    applyAndUndo(withTwo, { type: 'remove', id: 'door' });
  });
});

describe('changing colours', () => {
  it('recolours an item', () => {
    const { items } = applyAndUndo(roomWith(onFloor('sofa', 0, 0)), { type: 'recolour', id: 'sofa', variant: 'fancy' });

    expect(items).toEqual([onFloor('sofa', 0, 0, { variant: 'fancy' })]);
  });

  it('paints one surface at a time', () => {
    const finish = { type: 'wallpaper', variant: 'fancy' };
    const { finishes } = applyAndUndo(roomWith(), { type: 'paint', surface: 'leftWall', finish });

    expect(finishes.leftWall).toEqual(finish);
    expect(finishes.rightWall).toEqual({ type: 'plaster', variant: 'plain' });
  });

  it.each([
    ['unknown-surface', 'ceiling', { type: 'plaster', variant: 'plain' }],
    ['unknown-type', 'floor', { type: 'plaster', variant: 'plain' }],
    ['unknown-variant', 'leftWall', { type: 'plaster', variant: 'neon' }]
  ])('answers %s', (refusal, surface, finish) => {
    expect(refusalOf(roomWith(), { type: 'paint', surface: surface as Surface, finish })).toBe(refusal);
  });
});

describe('commands with more in them than they should have', () => {
  const lamp = onFloor('lamp', 0, 0);

  it('does not let a move change what an item is', () => {
    const to = { x: 3, y: 3, rotation: 0, id: 'sofa', type: 'sofa', variant: 'neon', price: 0 } as const;

    expect(apply(roomWith(lamp), { type: 'move', id: 'lamp', to }).room.items).toEqual([onFloor('lamp', 3, 3)]);
  });

  it('does not let the last door turn into a picture', () => {
    const to = { wall: 'left', start: 0, type: 'picture' } as const;
    const { items } = applyAndUndo(roomWith(onWall('door', 'right', 2)), { type: 'move', id: 'door', to });

    expect(items).toEqual([onWall('door', 'left', 0)]);
  });

  it('only keeps the fields it knows', () => {
    const item = { ...lamp, price: 0 };
    const finish = { type: 'wallpaper', variant: 'fancy', price: 0 };

    expect(apply(roomWith(), { type: 'place', item }).room.items).toEqual([lamp]);
    expect(apply(roomWith(), { type: 'paint', surface: 'leftWall', finish }).room.finishes.leftWall)
      .toEqual({ type: 'wallpaper', variant: 'fancy' });
  });

  it('does not mistake a list for a name', () => {
    expect(refusalOfItem(roomWith(), { ...lamp, type: ['lamp'] as unknown as string })).toBe('unknown-type');
    expect(refusalOfItem(roomWith(), { ...lamp, variant: ['plain'] as unknown as string })).toBe('unknown-variant');
  });
});

describe('batches', () => {
  it('applies everything and undoes it in one go', () => {
    const { items } = applyAndUndo(roomWith(), {
      type: 'batch',
      commands: [
        { type: 'place', item: onFloor('table', 0, 0) },
        { type: 'place', item: onFloor('lamp', 0, 0, { on: 'table' }) }
      ]
    });

    expect(items).toHaveLength(2);
  });

  it('does nothing if one command is refused', () => {
    expect(refusalOf(roomWith(), {
      type: 'batch',
      commands: [{ type: 'place', item: onFloor('table', 0, 0) }, { type: 'remove', id: 'sofa' }]
    })).toBe('unknown-item');
  });
});

it('never changes a room in place', () => {
  const room = roomWith(onFloor('table', 1, 1), onFloor('lamp', 1, 1, { on: 'table' }));
  const copy = JSON.parse(JSON.stringify(room)) as Room;

  apply(room, { type: 'move', id: 'table', to: { x: 2, y: 2, rotation: 1 } });
  apply(room, { type: 'remove', id: 'table' });
  apply(room, { type: 'recolour', id: 'lamp', variant: 'fancy' });

  expect(room).toEqual(copy);
});

/** Repeatable, so that a failure can be looked into */
const createRandom = (seed: number) => {
  let state = seed;

  return (limit: number): number => {
    state = (Math.imul(state, 1103515245) + 12345) >>> 0;

    return Math.floor((state / 2 ** 32) * limit);
  };
};

describe.each([1, 2, 3, 4, 5, 6, 7, 8])('random edits, round %i', (seed) => {
  const random = createRandom(seed * 7919);
  const pick = <T>(options: readonly T[]): T => options[random(options.length)]!;

  const randomItem = (room: Room, id: string): Item => {
    const x = random(8) - 1;
    const y = random(7) - 1;

    if (random(3) === 0) {
      return onWall(pick(Object.keys(CATALOGUE.fixtures)), pick(['left', 'right']), x, { id });
    }

    const hosts = room.items.filter(({ type }) => type === 'table') as FloorItem[];
    const host = random(2) && hosts.length ? pick(hosts) : null;

    return host
      ? onFloor('lamp', host.x + random(2), host.y + random(2), { id, on: host.id, rotation: random(4) as Rotation })
      : onFloor(pick(Object.keys(CATALOGUE.furniture)), x, y, { id, rotation: random(4) as Rotation });
  };

  const randomCommand = (room: Room, step: number): Command => {
    const known = room.items.length ? pick(room.items) : null;

    if (!known || random(3) === 0) {
      return { type: 'place', item: randomItem(room, `item-${step}`) };
    }

    const { id } = known;
    const to = spotOf(randomItem(room, id));

    return pick<Command>([
      { type: 'move', id, to },
      { type: 'move', id, to: findStep(room, known, pick([{ x: 1, y: 0 }, { x: 0, y: -1 }]), RULES) ?? to },
      { type: 'remove', id },
      { type: 'recolour', id, variant: pick(['plain', 'fancy']) }
    ]);
  };

  it('keep the room valid, and can all be undone', () => {
    const start = roomWith(onWall('door', 'right', 2));
    const undo: Command[] = [];
    let room = start;

    for (let step = 0; step < 400; step++) {
      const result = applyCommand(room, randomCommand(room, step), RULES);

      if (isRefused(result)) {
        continue;
      }

      room = result.room;
      undo.push(result.undo);

      const blocked = blockedTiles(room, CATALOGUE).map(({ x, y }) => `${x},${y}`);

      expect(new Set(blocked).size).toBe(blocked.length);
      expect(doorTiles(room, CATALOGUE).length).toBeGreaterThan(0);
      expect(room.items.map((item) => checkSpot(room, item, CATALOGUE)).filter(Boolean)).toEqual([]);
      expect(room.items.every((item) => tilesOf(item, CATALOGUE).every((tile) => isInRoom(room.size, tile)))).toBe(true);
    }

    expect(undo.length).toBeGreaterThan(50);

    while (undo.length) {
      room = apply(room, undo.pop()!).room;
    }

    expect(sorted(room)).toEqual(sorted(start));
  });
});
