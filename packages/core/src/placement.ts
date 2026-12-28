import { lookUp } from './catalogue.ts';
import { checkSpot, type Rules } from './command.ts';
import { isInRoom, isSameTile, type RoomSize, type Tile } from './grid.ts';
import {
  isOnWall,
  tilesOf,
  wallLength,
  WALLS,
  type FloorItem,
  type FloorSpot,
  type Item,
  type Room,
  type Spot
} from './room.ts';
import { rotateFootprint, rotatePoint, ROTATIONS, type Footprint, type Rotation } from './rotation.ts';
import type { Position } from './walk.ts';

const everyTile = ({ width, depth }: RoomSize): Tile[] =>
  Array.from({ length: width * depth }, (_, index) => ({ x: index % width, y: Math.floor(index / width) }));

const distance = (a: Position, b: Position): number => Math.hypot(a.x - b.x, a.y - b.y);

/** Sorts by a number, and keeps the order of whatever is equally far away */
const nearestFirst = <T>(options: readonly T[], distanceOf: (option: T) => number): T[] =>
  options.toSorted((a, b) => distanceOf(a) - distanceOf(b));

/** The furniture that an item on these tiles would stand on, if any. It may not fit there. */
const hostAt = (room: Room, item: FloorItem, { catalogue }: Rules): string | undefined => {
  if (!lookUp(catalogue.furniture, item.type)?.isSmall) {
    return undefined;
  }

  const [tile] = tilesOf(item, catalogue);

  return room.items.find((other) =>
    !isOnWall(other)
    && other.on === undefined
    && other.id !== item.id
    && lookUp(catalogue.furniture, other.type)?.surface != null
    && tilesOf(other, catalogue).some((covered) => tile && isSameTile(covered, tile)))?.id;
};

/** Puts an item on the furniture that is on a tile if it is small enough, and on the floor otherwise */
export const standAt = (
  room: Room,
  { id, type, variant }: Omit<Item, keyof Spot>,
  { x, y }: Tile,
  rotation: Rotation,
  rules: Rules
): FloorSpot => {
  const on = hostAt(room, { id, type, variant, x, y, rotation }, rules);

  return on === undefined ? { x, y, rotation } : { x, y, rotation, on };
};

/** Finds the nearest place where a new item fits, or null if the room is full */
export const findSpot = (room: Room, item: Omit<Item, keyof Spot>, near: Position, rules: Rules): Spot | null => {
  const { furniture, fixtures } = rules.catalogue;
  const fits = (spot: Spot): boolean => !checkSpot(room, { ...item, ...spot }, rules.catalogue);
  const fixture = lookUp(fixtures, item.type);

  if (fixture) {
    const spots = WALLS.flatMap((wall) =>
      Array.from({ length: wallLength(room.size, wall) }, (_, start) => ({ wall, start })));

    return nearestFirst(spots, ({ wall, start }) => {
      const middle = start + fixture.width / 2;

      return distance(near, wall === 'left' ? { x: 0, y: middle } : { x: middle, y: 0 });
    }).find(fits) ?? null;
  }

  const type = lookUp(furniture, item.type);

  if (!type) {
    return null;
  }

  // Facing the viewer if possible, and only turned away if it does not fit otherwise
  for (const rotation of [0, 3, 1, 2] as const) {
    const { width, depth } = rotateFootprint(type.footprint, rotation);
    const spots = everyTile(room.size).map((tile) => standAt(room, item, tile, rotation, rules));
    const spot = nearestFirst(spots, ({ x, y }) => distance(near, { x: x + width / 2, y: y + depth / 2 })).find(fits);

    if (spot) {
      return spot;
    }
  }

  return null;
};

/** Where the corner tile of an unrotated footprint ends up, counted from the origin of the rotated one */
const pivotOf = (footprint: Footprint, rotation: Rotation): Tile => {
  const { x, y } = rotatePoint(footprint, { x: 0.5, y: 0.5 }, rotation);

  return { x: x - 0.5, y: y - 0.5 };
};

/**
 * Finds the next quarter turn that fits, moving the item as little as possible. Turns around one of its own tiles, so
 * that four turns in the open bring it back to where it was. Returns null if it cannot turn at all.
 */
export const findTurn = (room: Room, item: FloorItem, rules: Rules): FloorSpot | null => {
  const footprint = lookUp(rules.catalogue.furniture, item.type)?.footprint;

  if (!footprint) {
    return null;
  }

  const from = pivotOf(footprint, item.rotation);
  const pivot = { x: item.x + from.x, y: item.y + from.y };
  const covered = tilesOf(item, rules.catalogue);

  for (const turns of [1, 2, 3]) {
    const rotation = ROTATIONS[(item.rotation + turns) % 4]!;
    const to = pivotOf(footprint, rotation);

    const spots = everyTile(room.size)
      .map((tile): FloorItem => ({ ...item, ...tile, rotation }))
      // Stays where it is, instead of jumping to the other side of the room
      .filter((turned) => tilesOf(turned, rules.catalogue).some((tile) => covered.some((old) => isSameTile(old, tile))));

    const spot = nearestFirst(spots, ({ x, y }) => distance(pivot, { x: x + to.x, y: y + to.y }))
      .find((turned) => !checkSpot(room, turned, rules.catalogue));

    if (spot) {
      const { x, y, on } = spot;

      return on === undefined ? { x, y, rotation } : { x, y, rotation, on };
    }
  }

  return null;
};

/** Finds the nearest place in one direction where an item fits, jumping over whatever is in the way */
export const findStep = (room: Room, item: Item, step: Tile, rules: Rules): Spot | null => {
  const { catalogue } = rules;

  if (isOnWall(item)) {
    const direction = item.wall === 'left' ? step.y : step.x;

    for (let start = item.start + direction; direction && start >= 0 && start < wallLength(room.size, item.wall); start += direction) {
      if (!checkSpot(room, { ...item, start }, catalogue)) {
        return { wall: item.wall, start };
      }
    }

    return null;
  }

  for (let x = item.x + step.x, y = item.y + step.y; isInRoom(room.size, { x, y }) && (step.x || step.y); x += step.x, y += step.y) {
    const spot = standAt(room, item, { x, y }, item.rotation, rules);

    if (!checkSpot(room, { id: item.id, type: item.type, variant: item.variant, ...spot }, catalogue)) {
      return spot;
    }
  }

  return null;
};
