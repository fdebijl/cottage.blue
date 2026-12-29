import { describe, expect, it } from 'vitest';

import { isSameTile, type Tile } from './grid.ts';
import { advance, createMoth, directMoth, directNear, hasSameGoal, settleMoth, type Moth, type MothAction } from './moth.ts';
import type { Room } from './room.ts';
import { CATALOGUE, onFloor, onWall, roomWith } from './test-rules.ts';
import { tileAt } from './walk.ts';

const sofa = onFloor('sofa', 2, 2);

/** Gives an order, and fails if it is impossible */
const send = (moth: Moth, action: MothAction, room: Room, ...others: Moth[]): Moth => {
  const sent = directMoth(moth, action, { room, catalogue: CATALOGUE, others });

  if (!sent) {
    throw new Error(`Cannot ${action.type}`);
  }

  return sent;
};

/** Walks until it is there, in steps like those of a screen */
const arrive = (moth: Moth, room: Room): Moth => {
  let walking = moth;

  while (walking.path.length) {
    walking = advance(walking, 0.05, room, CATALOGUE);
  }

  return walking;
};

const settle = (moth: Moth, before: Room, room: Room, ...others: Moth[]): Moth =>
  settleMoth(moth, before, { room, catalogue: CATALOGUE, others });

const seat = (index: number): MothAction => ({ type: 'sit', seat: { item: 'sofa', index } });
const isAt = (moth: Moth, tile: Tile): boolean => isSameTile(tileAt(moth.position), tile);

describe('walking', () => {
  it('goes where it is told, in as many steps as it likes', () => {
    const walking = send(createMoth({ x: 0, y: 0 }), { type: 'walk', to: { x: 3, y: 4 } }, roomWith());
    const [inSteps, atOnce] = [arrive(walking, roomWith()), advance(walking, 60, roomWith(), CATALOGUE)];

    expect(inSteps).toMatchObject({ position: { x: 3.5, y: 4.5 }, path: [] });
    expect(atOnce).toEqual(inSteps);
  });

  it('cannot walk into furniture or out of the room', () => {
    const surroundings = { room: roomWith(sofa), catalogue: CATALOGUE, others: [] };

    for (const to of [{ x: 2, y: 2 }, { x: -1, y: 0 }, { x: 0.5, y: 0 }, { x: NaN, y: 0 }]) {
      expect(directMoth(createMoth({ x: 0, y: 0 }), { type: 'walk', to }, surroundings)).toBeNull();
    }
  });

  it('stops next to someone else, even if they are still on their way', () => {
    const other = send(createMoth({ x: 5, y: 4 }), { type: 'walk', to: { x: 3, y: 3 } }, roomWith());
    const moth = arrive(send(createMoth({ x: 0, y: 0 }), { type: 'walk', to: { x: 3, y: 3 } }, roomWith(), other), roomWith());

    expect(isAt(moth, { x: 3, y: 3 })).toBe(false);
    expect(Math.hypot(moth.position.x - 3.5, moth.position.y - 3.5)).toBeLessThan(1.5);
  });

  it('shares a tile if there is no other one', () => {
    const others = Array.from({ length: 30 }, (_, index) => createMoth({ x: index % 6, y: Math.floor(index / 6) }));

    expect(isAt(arrive(send(createMoth({ x: 0, y: 0 }), { type: 'walk', to: { x: 3, y: 3 } }, roomWith(), ...others), roomWith()), { x: 3, y: 3 }))
      .toBe(true);
  });

  it('finds the nearest place that it can reach', () => {
    const wall = [0, 2, 4].map((x) => onFloor('table', x, 1, { id: `table-${x}` }));
    const room = roomWith(...wall);
    const surroundings = { room, catalogue: CATALOGUE, others: [] };

    expect(isAt(arrive(directNear(createMoth({ x: 0, y: 0 }), { x: 3, y: 4 }, surroundings), room), { x: 3, y: 0 })).toBe(true);
  });

  it('keeps some distance if there is space for it', () => {
    const place = (...others: Moth[]): Moth =>
      arrive(directNear(createMoth({ x: 0, y: 0 }), { x: 3, y: 2 }, { room: roomWith(), catalogue: CATALOGUE, others }), roomWith());
    const [first, second] = [place(), place(place())];
    const crowd = Array.from({ length: 29 }, (_, index) => createMoth({ x: index % 6, y: Math.floor(index / 6) }));

    expect(isAt(first, { x: 3, y: 2 })).toBe(true);
    expect(Math.hypot(second.position.x - 3.5, second.position.y - 2.5)).toBe(2);
    expect(isAt(place(...crowd), { x: 5, y: 4 })).toBe(true);
  });
});

describe('sitting', () => {
  const room = roomWith(sofa);

  it('walks to the front of a seat and sits down facing the same way as the sofa', () => {
    const moth = arrive(send(createMoth({ x: 0, y: 0 }), seat(1), room), room);

    expect(moth).toEqual({
      position: { x: 3.5, y: 2.5 },
      facing: { x: 0, y: 1 },
      path: [],
      errand: null,
      seat: { item: 'sofa', index: 1 }
    });
  });

  it('takes the other seat if someone has the first, or is about to', () => {
    const other = send(createMoth({ x: 5, y: 4 }), seat(0), room);
    const moth = arrive(send(createMoth({ x: 0, y: 0 }), seat(0), room, other), room);

    expect(moth.seat).toEqual({ item: 'sofa', index: 1 });
  });

  it('goes and stands next to a sofa that is full', () => {
    const others = [0, 1].map((index) => arrive(send(createMoth({ x: 5, y: 4 }), seat(index), room), room));
    const moth = arrive(send(createMoth({ x: 0, y: 0 }), seat(0), room, ...others), room);

    expect(moth.seat).toBeNull();
    expect(isAt(moth, { x: 0, y: 0 })).toBe(false);
  });

  it('stays on its seat if that is the one it is told to take, and gets up to walk', () => {
    const seated = arrive(send(createMoth({ x: 0, y: 0 }), seat(0), room), room);

    expect(send(seated, seat(0), room)).toBe(seated);
    expect(arrive(send(seated, { type: 'walk', to: { x: 5, y: 0 } }, room), room))
      .toMatchObject({ seat: null, position: { x: 5.5, y: 0.5 } });
  });

  it('cannot sit on what is not there', () => {
    const surroundings = { room, catalogue: CATALOGUE, others: [] };

    for (const reference of [{ item: 'sofa', index: 2 }, { item: 'sofa', index: 0.5 }, { item: 'chair', index: 0 }]) {
      expect(directMoth(createMoth({ x: 0, y: 0 }), { type: 'sit', seat: reference }, surroundings)).toBeNull();
    }
  });
});

describe('touching', () => {
  it('walks up to a window and faces the wall', () => {
    const room = roomWith(onWall('window', 'left', 2));
    const moth = arrive(send(createMoth({ x: 5, y: 2 }), { type: 'touch', item: 'window' }, room), room);

    expect(tileAt(moth.position).x).toBe(0);
    expect(moth.facing).toEqual({ x: -1, y: 0 });
  });

  it('faces the table when it reaches for the lamp on it', () => {
    const room = roomWith(onFloor('table', 2, 2), onFloor('lamp', 3, 2, { on: 'table' }));
    const moth = arrive(send(createMoth({ x: 0, y: 2 }), { type: 'touch', item: 'lamp' }, room), room);

    expect(tileAt(moth.position)).toEqual({ x: 1, y: 2 });
    expect(moth.facing).toEqual({ x: 1, y: 0 });
  });
});

describe('dealing with a change in the room', () => {
  it('ignores what is not in its way', () => {
    const walking = send(createMoth({ x: 0, y: 0 }), { type: 'walk', to: { x: 5, y: 0 } }, roomWith());

    expect(settle(walking, roomWith(), roomWith(onFloor('lamp', 0, 4)))).toBe(walking);
  });

  it('gets out from under new furniture', () => {
    const room = roomWith(onFloor('lamp', 1, 1));
    const moth = arrive(settle(createMoth({ x: 1, y: 1 }), roomWith(), room), room);

    expect(isAt(moth, { x: 1, y: 1 })).toBe(false);
  });

  it('finds another way to the same place', () => {
    const walking = send(createMoth({ x: 0, y: 2 }), { type: 'walk', to: { x: 5, y: 2 } }, roomWith());
    const room = roomWith(onFloor('lamp', 3, 2));

    expect(settle(walking, roomWith(), room).path).not.toContainEqual({ x: 3, y: 2 });
    expect(isAt(arrive(settle(walking, roomWith(), room), room), { x: 5, y: 2 })).toBe(true);
  });

  it('stops where it can if its destination is gone', () => {
    const walking = advance(send(createMoth({ x: 0, y: 2 }), { type: 'walk', to: { x: 5, y: 2 } }, roomWith()), 0.5, roomWith(), CATALOGUE);
    const room = roomWith(onFloor('lamp', 5, 2));
    const settled = settle(walking, roomWith(), room);

    expect(tileAt(arrive(settled, room).position)).toEqual(tileAt(walking.position));
  });

  it('jumps if it is locked in', () => {
    const before = roomWith();
    const room = roomWith(
      onFloor('lamp', 0, 0),
      onFloor('lamp', 1, 0, { id: 'lamp-2' }),
      onFloor('lamp', 0, 1, { id: 'lamp-3' })
    );

    expect(settle(createMoth({ x: 0, y: 0 }), before, room)).toMatchObject({ path: [], position: { x: 1.5, y: 1.5 } });
  });

  it('rides along on its sofa, and stands where the sofa was once it is gone', () => {
    const before = roomWith(sofa);
    const seated = arrive(send(createMoth({ x: 0, y: 0 }), seat(0), before), before);
    const moved = roomWith({ ...sofa, x: 0, y: 3, rotation: 1 });
    const riding = settle(seated, before, moved);

    expect(riding).toMatchObject({ seat: { item: 'sofa', index: 0 }, facing: { x: -1, y: 0 }, position: { x: 0.5, y: 3.5 } });
    expect(settle(riding, moved, roomWith())).toMatchObject({ seat: null, path: [], position: { x: 0.5, y: 3.5 } });
  });

  it('follows a sofa that moves while it is on its way there', () => {
    const before = roomWith(sofa);
    const walking = send(createMoth({ x: 0, y: 0 }), seat(0), before);
    const moved = roomWith({ ...sofa, x: 4, y: 4 });

    expect(arrive(settle(walking, before, moved), moved)).toMatchObject({ seat: { item: 'sofa', index: 0 }, position: { x: 4.5, y: 4.5 } });
    expect(arrive(settle(walking, before, roomWith()), roomWith()).seat).toBeNull();
  });
});

describe('hasSameGoal', () => {
  it('compares where moths end up, however far they are', () => {
    const room = roomWith(sofa);
    const walking = send(createMoth({ x: 0, y: 0 }), { type: 'walk', to: { x: 5, y: 0 } }, room);
    const sitting = send(createMoth({ x: 0, y: 0 }), seat(0), room);

    expect(hasSameGoal(walking, arrive(walking, room))).toBe(true);
    expect(hasSameGoal(sitting, arrive(sitting, room))).toBe(true);
    expect(hasSameGoal(walking, createMoth({ x: 0, y: 0 }))).toBe(false);
    expect(hasSameGoal(sitting, send(createMoth({ x: 0, y: 0 }), seat(1), room))).toBe(false);
    expect(hasSameGoal(sitting, walking)).toBe(false);
  });
});
