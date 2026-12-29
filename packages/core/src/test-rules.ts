import type { Catalogue } from './catalogue.ts';
import type { Rules } from './command.ts';
import { OWNS_EVERYTHING } from './inventory.ts';
import type { Finishes, FloorItem, Item, Room, WallItem } from './room.ts';

const variants = { plain: {}, fancy: {} };

/** A small catalogue for tests, so that they do not depend on the real furniture */
export const CATALOGUE: Catalogue = {
  furniture: {
    sofa: { footprint: { width: 2, depth: 1 }, surface: null, isSmall: false, seats: [{ x: 0.5, y: 0.5, z: 18 }, { x: 1.5, y: 0.5, z: 18 }], variants },
    table: { footprint: { width: 2, depth: 1 }, surface: 20, isSmall: false, seats: [], variants },
    lamp: { footprint: { width: 1, depth: 1 }, surface: null, isSmall: true, seats: [], variants }
  },
  fixtures: {
    window: { kind: 'window', width: 2, variants },
    door: { kind: 'door', width: 2, variants },
    picture: { kind: 'hanging', width: 1, variants }
  },
  finishes: {
    floor: { boards: { variants } },
    wall: { plaster: { variants }, wallpaper: { variants } },
    panels: { panelling: { variants } }
  }
};

export const RULES: Rules = { catalogue: CATALOGUE, inventory: OWNS_EVERYTHING };

export const FINISHES: Finishes = {
  floor: { type: 'boards', variant: 'plain' },
  leftWall: { type: 'plaster', variant: 'plain' },
  rightWall: { type: 'plaster', variant: 'plain' },
  leftPanels: { type: 'panelling', variant: 'plain' },
  rightPanels: { type: 'panelling', variant: 'plain' }
};

/** An item on the floor, named after its type */
export const onFloor = (type: string, x: number, y: number, rest: Partial<FloorItem> = {}): FloorItem =>
  ({ id: type, type, variant: 'plain', x, y, rotation: 0, ...rest });

export const onWall = (type: string, wall: WallItem['wall'], start: number, rest: Partial<WallItem> = {}): WallItem =>
  ({ id: type, type, variant: 'plain', wall, start, ...rest });

export const roomWith = (...items: Item[]): Room => ({ size: { width: 6, depth: 5 }, finishes: FINISHES, items });
