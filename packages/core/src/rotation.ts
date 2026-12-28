import type { RoomSize, Tile } from './grid.ts';

/** Quarter turns clockwise, seen from above. At 0, the front of an object faces the positive `y` direction. */
export type Rotation = 0 | 1 | 2 | 3;

export const ROTATIONS: readonly Rotation[] = [0, 1, 2, 3];

/** The number of tiles an object covers when it is not rotated */
export type Footprint = Readonly<RoomSize>;

export const rotateFootprint = ({ width, depth }: Footprint, rotation: Rotation): Footprint =>
  (rotation % 2 ? { width: depth, depth: width } : { width, depth });

/** Moves a point in an unrotated footprint to where it ends up when the footprint is rotated */
export const rotatePoint = <T extends Tile>({ width, depth }: Footprint, { x, y }: T, rotation: Rotation): Tile => {
  switch (rotation) {
    case 0:
      return { x, y };
    case 1:
      return { x: depth - y, y: x };
    case 2:
      return { x: width - x, y: depth - y };
    case 3:
      return { x: y, y: width - x };
  }
};

/** The direction an object faces, as a step on the grid */
export const facingStep = (rotation: Rotation): Tile =>
  [{ x: 0, y: 1 }, { x: -1, y: 0 }, { x: 0, y: -1 }, { x: 1, y: 0 }][rotation]!;

/** Every tile an object covers, with its footprint starting at `origin` */
export const coveredTiles = (origin: Tile, footprint: Footprint, rotation: Rotation): Tile[] => {
  const { width, depth } = rotateFootprint(footprint, rotation);

  return Array.from({ length: width * depth }, (_, index) =>
    ({ x: origin.x + (index % width), y: origin.y + Math.floor(index / width) }));
};
