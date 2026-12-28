import type { MothLook } from '@cottage/art';
import type { Tile } from '@cottage/core';
import type { Scene } from '@cottage/render';

/**
 * Everything that is hard to draw in one room: a sofa in all four rotations, lamps on a table, and a bookshelf that is
 * taller than most moths and has room behind it.
 */
export const layOutRoom = (sofaColour: string): Scene => ({
  shell: {
    size: { width: 8, depth: 8 },
    windows: [{ wall: 'left', start: 4.2, width: 1.8 }, { wall: 'right', start: 2.2, width: 1.8 }]
  },
  items: [
    { id: 'sofa-0', type: 'sofa', x: 5, y: 0, rotation: 0, variant: sofaColour },
    { id: 'sofa-1', type: 'sofa', x: 7, y: 2, rotation: 1, variant: sofaColour },
    { id: 'sofa-2', type: 'sofa', x: 2, y: 7, rotation: 2, variant: sofaColour },
    { id: 'sofa-3', type: 'sofa', x: 0, y: 4, rotation: 3, variant: sofaColour },
    { id: 'table', type: 'table', x: 3, y: 3, rotation: 0 },
    { id: 'lamp-1', type: 'lamp', x: 3, y: 3, rotation: 0, on: 'table' },
    { id: 'lamp-2', type: 'lamp', x: 4, y: 3, rotation: 3, variant: 'rose', on: 'table' },
    { id: 'shelf-1', type: 'bookshelf', x: 0, y: 0, rotation: 3 },
    { id: 'shelf-2', type: 'bookshelf', x: 5, y: 5, rotation: 0, variant: 'sage' }
  ]
});

export const PLAYER_START: Tile = { x: 3, y: 5 };

/** Enough company to fill the room, for measuring how well it runs */
export const CROWD: { id: string; tile: Tile; look: MothLook }[] = [
  { id: 'ash', tile: { x: 2, y: 1 }, look: { body: 'atlas', palette: 'russet', hat: null, held: 'mug' } },
  { id: 'birch', tile: { x: 6, y: 3 }, look: { body: 'pip', palette: 'rose', hat: null, held: 'strawberry' } },
  { id: 'clover', tile: { x: 1, y: 6 }, look: { body: 'luna', palette: 'dusk', hat: 'toadstool', held: null } },
  { id: 'dill', tile: { x: 5, y: 7 }, look: { body: 'pip', palette: 'tiger', hat: 'toadstool', held: null } },
  { id: 'elder', tile: { x: 2, y: 4 }, look: { body: 'atlas', palette: 'sage', hat: null, held: null } },
  { id: 'fern', tile: { x: 6, y: 1 }, look: { body: 'luna', palette: 'ermine', hat: null, held: 'mug' } },
  { id: 'gorse', tile: { x: 7, y: 6 }, look: { body: 'pip', palette: 'russet', hat: null, held: null } }
];
