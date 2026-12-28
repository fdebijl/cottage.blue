import { describe, expect, it } from 'vitest';

import { restoreRoom } from './restore.ts';
import { FINISHES, onFloor, onWall, roomWith, RULES } from './test-rules.ts';

const restore = (value: unknown) => restoreRoom(value, FINISHES, RULES);

describe('restoreRoom', () => {
  const room = roomWith(
    onFloor('lamp', 1, 1, { on: 'table' }),
    onFloor('table', 1, 1),
    onFloor('sofa', 3, 3, { rotation: 3, variant: 'fancy' }),
    onWall('door', 'right', 2)
  );

  it('returns the same room after a trip through JSON', () => {
    const restored = restore(JSON.parse(JSON.stringify(room)))!;

    expect(restored.lost).toBe(0);
    expect(restored.room).toEqual({ ...room, items: expect.arrayContaining([...room.items]) as unknown });
    expect(restored.room.items).toHaveLength(room.items.length);
  });

  it.each([
    null,
    'room',
    [],
    {},
    { ...room, size: { width: 1e6, depth: 8 } },
    { ...room, size: { width: 8, depth: '8' } },
    { ...room, items: 'none' }
  ])('gives up on %j', (value) => {
    expect(restore(value)).toBeNull();
  });

  it('leaves out what is not allowed, and keeps the rest', () => {
    const restored = restore({
      ...room,
      items: [
        ...room.items,
        null,
        { type: 'sofa' },
        onFloor('throne', 0, 0),
        onFloor('sofa', 3, 3, { id: 'on top' }),
        onFloor('sofa', 2, 0, { id: 'in front of the door' }),
        { ...onFloor('lamp', 0, 4), id: 'lamp' },
        { ...onFloor('sofa', 0, 4), id: 'text', x: '0' }
      ]
    })!;

    expect(restored.lost).toBe(7);
    expect(restored.room.items.map(({ id }) => id).toSorted()).toEqual(['door', 'lamp', 'sofa', 'table']);
  });

  it('falls back to the default colours and finishes', () => {
    const { room: restored } = restore({
      ...room,
      finishes: { floor: { type: 'lava', variant: 'hot' }, leftWall: { type: 'wallpaper', variant: 'neon' } },
      items: [onFloor('sofa', 0, 0, { variant: 'neon' }), onWall('door', 'right', 2)]
    })!;

    expect(restored.finishes).toEqual({ ...FINISHES, leftWall: { type: 'wallpaper', variant: 'plain' } });
    expect(restored.items).toContainEqual(onFloor('sofa', 0, 0));
  });

  it('gives a room without a door a new one, without calling it lost', () => {
    const restored = restore({ ...room, items: [onFloor('sofa', 3, 0, { id: 'door' })] })!;

    expect(restored.lost).toBe(0);
    expect(restored.room.items).toEqual([
      onFloor('sofa', 3, 0, { id: 'door' }),
      onWall('door', 'right', 1, { id: 'door-new' })
    ]);
  });
});
