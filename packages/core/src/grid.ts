export interface RoomSize {
  width: number;
  depth: number;
}

export interface Tile {
  x: number;
  y: number;
}

export const DEFAULT_ROOM_SIZE: Readonly<RoomSize> = { width: 8, depth: 8 };

/** Room sizes are data, so a room from elsewhere could claim to be a kilometre wide */
const SMALLEST_SIDE = 4;
const LARGEST_SIDE = 16;

const isSide = (length: number): boolean =>
  Number.isInteger(length) && length >= SMALLEST_SIDE && length <= LARGEST_SIDE;

export const isRoomSize = ({ width, depth }: RoomSize): boolean => isSide(width) && isSide(depth);

export const isInRoom = (size: RoomSize, { x, y }: Tile): boolean =>
  Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < size.width && y < size.depth;

export const isSameTile = (a: Tile, b: Tile): boolean => a.x === b.x && a.y === b.y;

export const addTiles = (a: Tile, b: Tile): Tile => ({ x: a.x + b.x, y: a.y + b.y });

export const everyTile = ({ width, depth }: RoomSize): Tile[] =>
  Array.from({ length: width * depth }, (_, index) => ({ x: index % width, y: Math.floor(index / width) }));

/** Sorts by a distance, and keeps the order of whatever is equally far away */
export const nearestFirst = <T>(options: readonly T[], distanceOf: (option: T) => number): T[] =>
  options
    .map((option) => ({ option, distance: distanceOf(option) }))
    .toSorted((a, b) => a.distance - b.distance)
    .map(({ option }) => option);
