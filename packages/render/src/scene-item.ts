import { directionOf, type Direction, type FurnitureAsset } from '@cottage/art';
import { facingStep, rotatePoint, type Position, type Rotation } from '@cottage/core';

/** A piece of furniture in the room */
export interface SceneItem {
  id: string;
  type: string;
  /** The tile nearest to the back corner that it covers */
  x: number;
  y: number;
  rotation: Rotation;
  variant?: string;
  /** The item it stands on, instead of the floor */
  on?: string;
}

export interface Seat {
  position: Position;
  /** Height in native pixels */
  height: number;
  /** Which way someone who sits here looks */
  direction: Direction;
}

export const seatsOf = ({ x, y, rotation }: SceneItem, { footprint, seats }: FurnitureAsset): Seat[] =>
  seats.map((seat) => {
    const point = rotatePoint(footprint, seat, rotation);

    return {
      position: { x: x + point.x, y: y + point.y },
      height: seat.z,
      direction: directionOf(facingStep(rotation))
    };
  });
