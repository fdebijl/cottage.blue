import { STARTER_ROOM, type Finishes, type Surface } from '@cottage/core';
import { describe, expect, it } from 'vitest';

import { project } from '../iso.ts';
import { drawSwatch, FINISHES } from './finishes.ts';
import { drawShell, layOutBays, type RoomShell, type ShellFixture } from './shell.ts';

describe('layOutBays', () => {
  it('divides a bare wall into even bays', () => {
    expect(layOutBays(8, [])).toEqual([[0, 2], [2, 4], [4, 6], [6, 8]]);
    expect(layOutBays(5, [])).toEqual([[0, 2], [2, 3], [3, 5]]);
  });

  it('gives every window and door its own bay', () => {
    expect(layOutBays(8, [{ start: 5, width: 2 }, { start: 1, width: 3 }])).toEqual([[0, 1], [1, 4], [4, 5], [5, 7], [7, 8]]);
  });

  it('shares a timber between neighbours, and with the ends of the wall', () => {
    expect(layOutBays(6, [{ start: 0, width: 2 }, { start: 2, width: 2 }, { start: 4, width: 2 }]))
      .toEqual([[0, 2], [2, 4], [4, 6]]);
  });

  it('always covers the whole wall on whole tiles', () => {
    for (let length = 4; length <= 16; length++) {
      for (let start = 0; start + 2 <= length; start++) {
        const bays = layOutBays(length, [{ start, width: 2 }]);

        expect(bays[0]![0]).toBe(0);
        expect(bays.at(-1)![1]).toBe(length);
        expect(bays.every(([from, to], index) => to > from && Number.isInteger(to) && from === (bays[index - 1]?.[1] ?? 0)))
          .toBe(true);
      }
    }
  });
});

const WINDOW: ShellFixture = {
  kind: 'window',
  wall: 'right',
  start: 2,
  width: 2,
  glass: { from: 0.4, to: 1.6, mullions: [1], isRound: false }
};

const { finishes } = STARTER_ROOM;
const shell = (changes: Partial<RoomShell> = {}): RoomShell =>
  ({ size: { width: 5, depth: 4 }, finishes, fixtures: [], ...changes });

/** The colour at a position in the room */
const colourAt = (image: ReturnType<typeof drawShell>, x: number, y: number, z = 0): number => {
  const point = project(x, y, z);

  return image.get(Math.floor(image.origin.x + point.x), Math.floor(image.origin.y + point.y));
};

const countChanges = (a: ReturnType<typeof drawShell>, b: ReturnType<typeof drawShell>): number =>
  a.data.filter((colour, index) => colour !== b.data[index]).length;

describe('drawShell', () => {
  it('lets the sun in through a window in the right wall, and moves the light along with it', () => {
    const bare = drawShell(shell());
    const early = drawShell(shell({ fixtures: [WINDOW] }));
    const late = drawShell(shell({ fixtures: [{ ...WINDOW, start: 0 }] }));

    expect(colourAt(early, 3.2, 1.5)).not.toBe(colourAt(bare, 3.2, 1.5));
    expect(colourAt(late, 3.2, 1.5)).toBe(colourAt(bare, 3.2, 1.5));
    expect(colourAt(late, 1.2, 1.5)).not.toBe(colourAt(bare, 1.2, 1.5));
  });

  it('puts timbers beside a door, but not behind a picture', () => {
    const bare = drawShell(shell());
    const withDoor = drawShell(shell({ fixtures: [{ ...WINDOW, kind: 'door', start: 1, glass: null }] }));
    const withPicture = drawShell(shell({ fixtures: [{ ...WINDOW, kind: 'hanging', start: 1, glass: null }] }));

    expect(countChanges(bare, withDoor)).toBeGreaterThan(200);
    expect(countChanges(bare, withPicture)).toBe(0);
  });

  it('leaves out the brace where something hangs', () => {
    const picture: ShellFixture = { kind: 'hanging', wall: 'left', start: 2, width: 1, glass: null };

    expect(countChanges(drawShell(shell()), drawShell(shell({ fixtures: [picture] })))).toBeGreaterThan(100);
  });

  it.each(['floor', 'leftWall', 'rightWall', 'leftPanels', 'rightPanels'] as const)('paints the %s on its own', (surface) => {
    const others: Record<Surface, Finishes[Surface]> = {
      floor: { type: 'tiles', variant: 'stone' },
      leftWall: { type: 'plaster', variant: 'dusk' },
      rightWall: { type: 'wallpaper', variant: 'berry' },
      leftPanels: { type: 'wainscot', variant: 'barn' },
      rightPanels: { type: 'panelling', variant: 'dusk' }
    };
    const spots: Record<Surface, [x: number, y: number, z: number]> = {
      floor: [2.4, 2.4, 0],
      leftWall: [0, 1.5, 65],
      rightWall: [1.4, 0, 65],
      leftPanels: [0, 1.4, 18],
      rightPanels: [1.4, 0, 18]
    };

    const before = drawShell(shell());
    const after = drawShell(shell({ finishes: { ...finishes, [surface]: others[surface] } }));

    for (const [name, [x, y, z]] of Object.entries(spots)) {
      expect(colourAt(after, x, y, z) === colourAt(before, x, y, z)).toBe(name !== surface);
    }
  });

  it('falls back to the first finish if it does not know one', () => {
    const unknown = { ...finishes, floor: { type: 'lava', variant: 'hot' }, leftWall: { type: 'plaster', variant: 'neon' } };

    expect(countChanges(drawShell(shell({ finishes: unknown })), drawShell(shell()))).toBe(0);
  });
});

it('fills the swatch of every finish', () => {
  for (const kind of ['floor', 'wall', 'panels'] as const) {
    for (const [type, { variants }] of Object.entries(FINISHES[kind])) {
      const swatches = Object.keys(variants).map((variant) => drawSwatch(kind, { type, variant }));

      expect(swatches.every(({ data }) => data.every(Boolean))).toBe(true);
      expect(new Set(swatches.map(({ data }) => data.join())).size).toBe(swatches.length);
    }
  }
});
