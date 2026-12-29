import { lookUp, type Catalogue, type FurnitureType } from './catalogue.ts';
import type { Tile } from './grid.ts';
import { findItem, isOnWall, type FloorItem, type Room } from './room.ts';
import { facingStep, rotatePoint } from './rotation.ts';
import type { Position } from './walk.ts';

export interface SeatReference {
  item: string;
  /** Index in the seats of that item */
  index: number;
}

export interface Seat {
  position: Position;
  /** Height in native pixels */
  height: number;
  /** Which way someone who sits here looks, as a step on the grid */
  facing: Tile;
}

export const isSameSeat = (a: SeatReference, b: SeatReference): boolean => a.item === b.item && a.index === b.index;

export const seatsOf = ({ x, y, rotation }: FloorItem, { footprint, seats }: FurnitureType): Seat[] =>
  seats.map((seat) => {
    const point = rotatePoint(footprint, seat, rotation);

    return { position: { x: x + point.x, y: y + point.y }, height: seat.z, facing: facingStep(rotation) };
  });

/** Finds out where a seat is, or returns null if it does not exist */
export const findSeat = (room: Room, { item: id, index }: SeatReference, { furniture }: Catalogue): Seat | null => {
  const item = findItem(room, id);
  const type = item && !isOnWall(item) ? lookUp(furniture, item.type) : undefined;

  return type ? seatsOf(item as FloorItem, type)[index] ?? null : null;
};
