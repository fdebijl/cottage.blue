import { lookUp, type Catalogue, type SurfaceKind } from './catalogue.ts';
import { isSameTile, type RoomSize, type Tile } from './grid.ts';
import { coveredTiles, type Rotation } from './rotation.ts';

/** The two walls that are drawn. The left wall is the plane `x = 0`, the right wall is `y = 0`. */
export type Wall = 'left' | 'right';

export const WALLS: readonly Wall[] = ['left', 'right'];

/** Everything that can have a finish. Walls have an upper part, and panels below the rail. */
export const SURFACES = {
  floor: 'floor',
  leftWall: 'wall',
  rightWall: 'wall',
  leftPanels: 'panels',
  rightPanels: 'panels'
} as const satisfies Record<string, SurfaceKind>;

export type Surface = keyof typeof SURFACES;

export interface Finish {
  type: string;
  variant: string;
}

export type Finishes = Readonly<Record<Surface, Finish>>;

export interface FloorSpot {
  /** The tile nearest to the back corner that it covers */
  x: number;
  y: number;
  rotation: Rotation;
  /** The item it stands on, instead of the floor */
  on?: string;
}

export interface WallSpot {
  wall: Wall;
  /** The tile nearest to the back corner that it covers, counted along the wall */
  start: number;
}

export type Spot = FloorSpot | WallSpot;

interface Belonging {
  id: string;
  type: string;
  variant: string;
}

export interface FloorItem extends Belonging, FloorSpot {}

export interface WallItem extends Belonging, WallSpot {}

export type Item = FloorItem | WallItem;

/** Items are named by whoever places them. Keeps the names short, and free of characters that a database cannot store. */
export const isItemId = (value: unknown): value is string => typeof value === 'string' && /^[\w-]{1,64}$/.test(value);

/** Everything there is to know about how a room looks. Never changed in place: every edit makes a new one. */
export interface Room {
  size: Readonly<RoomSize>;
  finishes: Finishes;
  items: readonly Item[];
}

export const isOnWall = <T extends Spot>(spot: T): spot is T & WallSpot => 'wall' in spot;

/** Copies only what describes a place, whatever else the item or the spot contains */
export const spotOf = (spot: Spot): Spot => {
  if (isOnWall(spot)) {
    return { wall: spot.wall, start: spot.start };
  }

  const { x, y, rotation, on } = spot;

  return on === undefined ? { x, y, rotation } : { x, y, rotation, on };
};

export const isSameSpot = (a: Spot, b: Spot): boolean =>
  (isOnWall(a)
    ? isOnWall(b) && a.wall === b.wall && a.start === b.start
    : !isOnWall(b) && isSameTile(a, b) && a.rotation === b.rotation && a.on === b.on);

/** Whether two rooms look the same. The order of the items means nothing. */
export const isSameRoom = (a: Room, b: Room): boolean =>
  a.size.width === b.size.width
  && a.size.depth === b.size.depth
  && (Object.keys(SURFACES) as Surface[]).every((surface) =>
    a.finishes[surface].type === b.finishes[surface].type && a.finishes[surface].variant === b.finishes[surface].variant)
  && a.items.length === b.items.length
  && a.items.every((item) => {
    const other = findItem(b, item.id);

    return other !== undefined && other.type === item.type && other.variant === item.variant && isSameSpot(item, other);
  });

export const wallLength = ({ width, depth }: RoomSize, wall: Wall): number => (wall === 'left' ? depth : width);

export const findItem = ({ items }: Room, id: string): Item | undefined => items.find((item) => item.id === id);

/** What stands on an item */
export const guestsOf = ({ items }: Room, id: string): FloorItem[] =>
  items.filter((item): item is FloorItem => !isOnWall(item) && item.on === id);

/** The tiles that an item covers, or the ones along the wall in front of it */
export const tilesOf = (item: Item, { furniture, fixtures }: Catalogue): Tile[] => {
  if (isOnWall(item)) {
    return Array.from({ length: lookUp(fixtures, item.type)?.width ?? 0 }, (_, index) =>
      (item.wall === 'left' ? { x: 0, y: item.start + index } : { x: item.start + index, y: 0 }));
  }

  const type = lookUp(furniture, item.type);

  return type ? coveredTiles(item, type.footprint, item.rotation) : [];
};

/** The tiles that nobody can walk on */
export const blockedTiles = ({ items }: Room, catalogue: Catalogue): Tile[] =>
  items.filter((item) => !isOnWall(item) && item.on === undefined).flatMap((item) => tilesOf(item, catalogue));

/** The tiles in front of the doors, which have to stay free */
export const doorTiles = ({ items }: Room, catalogue: Catalogue): Tile[] =>
  items
    .filter((item) => isOnWall(item) && lookUp(catalogue.fixtures, item.type)?.kind === 'door')
    .flatMap((item) => tilesOf(item, catalogue));
