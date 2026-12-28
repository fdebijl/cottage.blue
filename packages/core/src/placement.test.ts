import { describe, expect, it } from 'vitest';

import { applyCommand, checkSpot, isRefused } from './command.ts';
import { findSpot, findStep, findTurn, standAt } from './placement.ts';
import { blockedTiles, type FloorItem, type Item, type Room } from './room.ts';
import { CATALOGUE, onFloor, onWall, roomWith, RULES } from './test-rules.ts';

const thing = (type: string) => ({ id: 'new', type, variant: 'plain' });

describe('findSpot', () => {
  it('takes the nearest free place, facing the viewer', () => {
    expect(findSpot(roomWith(), thing('sofa'), { x: 3, y: 2.5 }, RULES)).toEqual({ x: 2, y: 2, rotation: 0 });
  });

  it('puts small things on a table if that is nearest', () => {
    const room = roomWith(onFloor('table', 2, 2));

    expect(findSpot(room, thing('lamp'), { x: 2.5, y: 2.5 }, RULES)).toEqual({ x: 2, y: 2, rotation: 0, on: 'table' });
    expect(findSpot(room, thing('sofa'), { x: 3, y: 2.5 }, RULES)).not.toHaveProperty('on');
  });

  it('finds a wall for windows and doors', () => {
    const room = roomWith(onWall('window', 'left', 0));

    expect(findSpot(room, thing('door'), { x: 0, y: 1 }, RULES)).toEqual({ wall: 'right', start: 0 });
    expect(findSpot(room, thing('picture'), { x: 0, y: 4 }, RULES)).toEqual({ wall: 'left', start: 3 });
  });

  it('fills the whole room, and then gives up', () => {
    let room: Room = roomWith(onWall('door', 'right', 0));

    for (let count = 0; ; count++) {
      const item = { id: `sofa-${count}`, type: 'sofa', variant: 'plain' };
      const spot = findSpot(room, item, { x: 3, y: 3 }, RULES);

      if (!spot) {
        break;
      }

      const result = applyCommand(room, { type: 'place', item: { ...item, ...spot } as Item }, RULES);

      if (isRefused(result)) {
        throw new Error(`Refused: ${result.refusal}`);
      }

      room = result.room;
    }

    // Every tile, except the two in front of the door
    expect(blockedTiles(room, CATALOGUE)).toHaveLength(6 * 5 - 2);
  });

  it('turns things if they do not fit otherwise', () => {
    const rows = [0, 1, 2, 3, 4].flatMap((y) => [0, 2].map((x) => onFloor('sofa', x, y, { id: `${x},${y}` })));
    const column = [0, 1, 4].map((y) => onFloor('lamp', 4, y, { id: `lamp-${y}` }));
    const last = [0, 1, 2, 3, 4].map((y) => onFloor('lamp', 5, y, { id: `last-${y}` }));

    expect(findSpot(roomWith(...rows, ...column, ...last), thing('sofa'), { x: 0, y: 0 }, RULES))
      .toEqual({ x: 4, y: 2, rotation: 3 });
  });

  it('knows nothing about things that do not exist', () => {
    expect(findSpot(roomWith(), thing('throne'), { x: 0, y: 0 }, RULES)).toBeNull();
  });
});

describe('findTurn', () => {
  it('comes back to where it was after four turns', () => {
    const sofa = onFloor('sofa', 2, 2);
    let item = sofa;

    const rotations = [1, 2, 3, 4].map(() => {
      item = { ...item, ...findTurn(roomWith(item), item, RULES)! };

      return item.rotation;
    });

    expect(rotations).toEqual([1, 2, 3, 0]);
    expect(item).toEqual(sofa);
  });

  it('moves over if there is no space on one side', () => {
    const sofa = onFloor('sofa', 0, 4);
    const turn = findTurn(roomWith(sofa), sofa, RULES)!;

    expect(turn).toEqual({ x: 0, y: 3, rotation: 1 });
  });

  it('skips a quarter turn that does not fit', () => {
    const sofa = onFloor('sofa', 0, 0);
    const room = roomWith(sofa, onFloor('table', 0, 1));

    expect(findTurn(room, sofa, RULES)).toEqual({ x: 0, y: 0, rotation: 2 });
  });

  it('keeps a lamp on its table', () => {
    const lamp = onFloor('lamp', 1, 1, { on: 'table' });

    expect(findTurn(roomWith(onFloor('table', 1, 1), lamp), lamp, RULES)).toEqual({ x: 1, y: 1, rotation: 1, on: 'table' });
  });
});

describe('findStep', () => {
  it('jumps over furniture, but not over walls', () => {
    const lamp = onFloor('lamp', 0, 0);
    const room = roomWith(lamp, onFloor('sofa', 1, 0));

    expect(findStep(room, lamp, { x: 1, y: 0 }, RULES)).toEqual({ x: 3, y: 0, rotation: 0 });
    expect(findStep(room, lamp, { x: -1, y: 0 }, RULES)).toBeNull();
  });

  it('climbs onto a table and off again', () => {
    const table = onFloor('table', 1, 0);
    const lamp = onFloor('lamp', 0, 0);
    const climbed = findStep(roomWith(table, lamp), lamp, { x: 1, y: 0 }, RULES)!;

    expect(climbed).toEqual({ x: 1, y: 0, rotation: 0, on: 'table' });

    const onTable = { ...lamp, ...climbed } as FloorItem;

    expect(findStep(roomWith(table, onTable), onTable, { x: -1, y: 0 }, RULES)).toEqual({ x: 0, y: 0, rotation: 0 });
  });

  it('slides things along their own wall', () => {
    const picture = onWall('picture', 'left', 0);
    const room = roomWith(picture, onWall('window', 'left', 1));

    expect(findStep(room, picture, { x: 0, y: 1 }, RULES)).toEqual({ wall: 'left', start: 3 });
    expect(findStep(room, picture, { x: 1, y: 0 }, RULES)).toBeNull();
  });
});

it('does not stand on a table with a table', () => {
  const spot = standAt(roomWith(onFloor('table', 1, 1)), thing('table'), { x: 1, y: 1 }, 0, RULES);

  expect(spot).toEqual({ x: 1, y: 1, rotation: 0 });
  expect(checkSpot(roomWith(onFloor('table', 1, 1)), { ...thing('table'), ...spot }, CATALOGUE)).toBe('occupied');
});
