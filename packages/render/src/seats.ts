import { directionOf, type Direction, type FurnitureAsset } from '@cottage/art';
import { facingStep, rotatePoint, type FloorItem, type Position } from '@cottage/core';

export interface Seat {
  position: Position;
  /** Height in native pixels */
  height: number;
  /** Which way someone who sits here looks */
  direction: Direction;
}

export const seatsOf = ({ x, y, rotation }: FloorItem, { footprint, seats }: FurnitureAsset): Seat[] =>
  seats.map((seat) => {
    const point = rotatePoint(footprint, seat, rotation);

    return {
      position: { x: x + point.x, y: y + point.y },
      height: seat.z,
      direction: directionOf(facingStep(rotation))
    };
  });
