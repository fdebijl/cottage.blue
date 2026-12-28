import { DEFAULT_ROOM_SIZE } from './grid.ts';
import type { Room } from './room.ts';

/** The room that everyone starts with */
export const STARTER_ROOM: Room = {
  size: DEFAULT_ROOM_SIZE,
  finishes: {
    floor: { type: 'floorboards', variant: 'oak' },
    leftWall: { type: 'plaster', variant: 'cream' },
    rightWall: { type: 'plaster', variant: 'cream' },
    leftPanels: { type: 'panelling', variant: 'sage' },
    rightPanels: { type: 'panelling', variant: 'sage' }
  },
  items: [
    { id: 'window-left', type: 'wide-window', variant: 'oak', wall: 'left', start: 3 },
    { id: 'window-right', type: 'wide-window', variant: 'oak', wall: 'right', start: 1 },
    { id: 'door', type: 'door', variant: 'barn', wall: 'right', start: 5 },
    { id: 'shelf', type: 'bookshelf', variant: 'oak', x: 0, y: 0, rotation: 3 },
    { id: 'sofa', type: 'sofa', variant: 'russet', x: 0, y: 4, rotation: 3 },
    { id: 'table', type: 'table', variant: 'sage', x: 2, y: 4, rotation: 3 },
    { id: 'lamp', type: 'lamp', variant: 'cream', x: 2, y: 5, rotation: 3, on: 'table' }
  ]
};
