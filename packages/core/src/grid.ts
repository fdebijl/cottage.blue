export interface RoomSize {
  width: number;
  depth: number;
}

export interface Tile {
  x: number;
  y: number;
}

export const DEFAULT_ROOM_SIZE: Readonly<RoomSize> = { width: 8, depth: 8 };

export const isInRoom = (size: RoomSize, { x, y }: Tile): boolean =>
  Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < size.width && y < size.depth;
