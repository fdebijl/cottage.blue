import { hasVariant, lookUp, type Catalogue, type FixtureType, type FurnitureType } from './catalogue.ts';
import { isInRoom, isSameTile, type Tile } from './grid.ts';
import { countPlaced, type Inventory } from './inventory.ts';
import {
  doorTiles,
  findItem,
  guestsOf,
  isOnWall,
  spotOf,
  SURFACES,
  tilesOf,
  wallLength,
  WALLS,
  type Finish,
  type FloorItem,
  type FloorSpot,
  type Item,
  type Room,
  type Spot,
  type Surface,
  type WallItem
} from './room.ts';
import { rotateFootprint, rotatePoint, ROTATIONS, type Footprint, type Rotation } from './rotation.ts';

/** Everything a player can do to a room */
export type Command =
  | { type: 'place'; item: Item }
  /** Takes along whatever stands on the item */
  | { type: 'move'; id: string; to: Spot }
  /** Also removes whatever stands on the item */
  | { type: 'remove'; id: string }
  | { type: 'recolour'; id: string; variant: string }
  | { type: 'paint'; surface: Surface; finish: Finish }
  /** Several commands that count as one. If one of them is refused, none of them happen. */
  | { type: 'batch'; commands: readonly Command[] };

export type Refusal =
  | 'unknown-type'
  | 'unknown-variant'
  | 'unknown-surface'
  | 'unknown-item'
  | 'duplicate-item'
  | 'not-owned'
  | 'outside'
  /** Furniture on a wall, or on something that cannot hold it */
  | 'wrong-place'
  | 'occupied'
  | 'blocks-door'
  | 'last-door';

/** What decides whether a command is allowed, apart from the room itself */
export interface Rules {
  catalogue: Catalogue;
  inventory: Inventory;
}

export interface Edit {
  room: Room;
  /** The command that turns the new room back into the old one */
  undo: Command;
}

export interface Refused {
  refusal: Refusal;
}

export const isRefused = (result: object): result is Refused => 'refusal' in result;

const refuse = (refusal: Refusal): Refused => ({ refusal });

const overlap = (a: readonly Tile[], b: readonly Tile[]): boolean =>
  a.some((tile) => b.some((other) => isSameTile(tile, other)));

const checkWallSpot = (room: Room, item: WallItem, { width, kind }: FixtureType, catalogue: Catalogue): Refusal | null => {
  if (
    !WALLS.includes(item.wall)
    || !Number.isInteger(item.start)
    || item.start < 0
    || item.start + width > wallLength(room.size, item.wall)
  ) {
    return 'outside';
  }

  const isTaken = room.items.some((other) => {
    const length = isOnWall(other) && other.wall === item.wall && lookUp(catalogue.fixtures, other.type)?.width;

    return length && item.start < (other as WallItem).start + length && (other as WallItem).start < item.start + width;
  });

  if (isTaken) {
    return 'occupied';
  }

  const isBlocked = kind === 'door' && room.items.some((other) =>
    !isOnWall(other) && overlap(tilesOf(item, catalogue), tilesOf(other, catalogue)));

  return isBlocked ? 'blocks-door' : null;
};

const canHold = (room: Room, item: FloorItem, { isSmall }: FurnitureType, catalogue: Catalogue): boolean => {
  const host = findItem(room, item.on!);

  if (!isSmall || !host || isOnWall(host) || host.on !== undefined || guestsOf(room, item.id).length) {
    return false;
  }

  const top = tilesOf(host, catalogue);

  return lookUp(catalogue.furniture, host.type)?.surface != null
    && tilesOf(item, catalogue).every((tile) => overlap([tile], top));
};

const checkFloorSpot = (room: Room, item: FloorItem, type: FurnitureType, catalogue: Catalogue): Refusal | null => {
  const tiles = ROTATIONS.includes(item.rotation) ? tilesOf(item, catalogue) : [];

  if (!tiles.length || !tiles.every((tile) => isInRoom(room.size, tile))) {
    return 'outside';
  }

  if (item.on !== undefined && !canHold(room, item, type, catalogue)) {
    return 'wrong-place';
  }

  if (item.on === undefined && overlap(tiles, doorTiles(room, catalogue))) {
    return 'blocks-door';
  }

  const isTaken = room.items.some((other) =>
    !isOnWall(other) && other.on === item.on && overlap(tiles, tilesOf(other, catalogue)));

  return isTaken ? 'occupied' : null;
};

/** Finds out why an item cannot be where it says it is, or returns null if it can. Ignores the item itself. */
export const checkSpot = (room: Room, item: Item, catalogue: Catalogue): Refusal | null => {
  const others = { ...room, items: room.items.filter(({ id }) => id !== item.id) };

  if (isOnWall(item)) {
    const type = lookUp(catalogue.fixtures, item.type);

    // Furniture on a wall is a mistake, but it does exist
    return type
      ? checkWallSpot(others, item, type, catalogue)
      : lookUp(catalogue.furniture, item.type) ? 'wrong-place' : 'unknown-type';
  }

  const type = lookUp(catalogue.furniture, item.type);

  return type
    ? checkFloorSpot(others, item, type, catalogue)
    : lookUp(catalogue.fixtures, item.type) ? 'wrong-place' : 'unknown-type';
};

/** Keeps an item in the same place on its host when the host moves or turns */
const carry = (guest: FloorItem, size: Footprint, hostSize: Footprint, from: FloorSpot, to: FloorSpot): FloorItem => {
  const turns = ((to.rotation - from.rotation + 4) % 4) as Rotation;
  const { width, depth } = rotateFootprint(size, guest.rotation);
  const top = rotateFootprint(hostSize, from.rotation);
  const corner = { x: guest.x - from.x, y: guest.y - from.y };
  const a = rotatePoint(top, corner, turns);
  const b = rotatePoint(top, { x: corner.x + width, y: corner.y + depth }, turns);

  return {
    ...guest,
    x: to.x + Math.min(a.x, b.x),
    y: to.y + Math.min(a.y, b.y),
    rotation: ((guest.rotation + turns) % 4) as Rotation
  };
};

/** A spot that comes with a command may contain more than a spot, which must not end up in the item */
const withSpot = ({ id, type, variant }: Item, spot: Spot): Item => ({ id, type, variant, ...spotOf(spot) });

/** Moves an item and whatever stands on it, without checking whether they fit */
export const moveItem = (room: Room, id: string, to: Spot, { furniture }: Catalogue): Room => {
  const moved = findItem(room, id);

  if (!moved) {
    return room;
  }

  return {
    ...room,
    items: room.items.map((item) => {
      if (item === moved) {
        return withSpot(item, to);
      }

      if (isOnWall(item) || isOnWall(moved) || isOnWall(to) || item.on !== id) {
        return item;
      }

      const size = lookUp(furniture, item.type)?.footprint;
      const hostSize = lookUp(furniture, moved.type)?.footprint;

      return size && hostSize ? carry(item, size, hostSize, moved, to) : item;
    })
  };
};

const place = (room: Room, item: Item, { catalogue, inventory }: Rules): Edit | Refused => {
  if (findItem(room, item.id)) {
    return refuse('duplicate-item');
  }

  const refusal = checkSpot(room, item, catalogue);

  if (refusal) {
    return refuse(refusal);
  }

  const type = lookUp<FurnitureType | FixtureType>(isOnWall(item) ? catalogue.fixtures : catalogue.furniture, item.type)!;

  if (!hasVariant(type, item.variant)) {
    return refuse('unknown-variant');
  }

  if (countPlaced(room, item.type) >= inventory.countOf(item.type)) {
    return refuse('not-owned');
  }

  return { room: { ...room, items: [...room.items, withSpot(item, item)] }, undo: { type: 'remove', id: item.id } };
};

const move = (room: Room, id: string, to: Spot, { catalogue }: Rules): Edit | Refused => {
  const item = findItem(room, id);

  if (!item) {
    return refuse('unknown-item');
  }

  const refusal = checkSpot(room, withSpot(item, to), catalogue);

  // Whatever stands on the item covers the same tiles, so it fits wherever the item does
  return refusal ? refuse(refusal) : { room: moveItem(room, id, to, catalogue), undo: { type: 'move', id, to: spotOf(item) } };
};

const remove = (room: Room, id: string, { catalogue }: Rules): Edit | Refused => {
  const item = findItem(room, id);

  if (!item) {
    return refuse('unknown-item');
  }

  const isDoor = (other: Item): boolean => isOnWall(other) && lookUp(catalogue.fixtures, other.type)?.kind === 'door';

  if (isDoor(item) && room.items.filter(isDoor).length === 1) {
    return refuse('last-door');
  }

  const guests = guestsOf(room, id);
  const undo: Command[] = [item, ...guests].map((removed) => ({ type: 'place', item: removed }));

  return {
    room: { ...room, items: room.items.filter((other) => other !== item && !guests.includes(other as FloorItem)) },
    undo: undo.length === 1 ? undo[0]! : { type: 'batch', commands: undo }
  };
};

const recolour = (room: Room, id: string, variant: string, { catalogue }: Rules): Edit | Refused => {
  const item = findItem(room, id);

  if (!item) {
    return refuse('unknown-item');
  }

  const type = lookUp<FurnitureType | FixtureType>(isOnWall(item) ? catalogue.fixtures : catalogue.furniture, item.type);

  if (!type || !hasVariant(type, variant)) {
    return refuse('unknown-variant');
  }

  return {
    room: { ...room, items: room.items.map((other) => (other === item ? { ...item, variant } : other)) },
    undo: { type: 'recolour', id, variant: item.variant }
  };
};

const paint = (room: Room, surface: Surface, finish: Finish, { catalogue, inventory }: Rules): Edit | Refused => {
  if (!Object.hasOwn(SURFACES, surface)) {
    return refuse('unknown-surface');
  }

  const type = lookUp(catalogue.finishes[SURFACES[surface]], finish.type);

  if (!type) {
    return refuse('unknown-type');
  }

  if (!hasVariant(type, finish.variant)) {
    return refuse('unknown-variant');
  }

  if (inventory.countOf(finish.type) < 1) {
    return refuse('not-owned');
  }

  return {
    room: { ...room, finishes: { ...room.finishes, [surface]: { type: finish.type, variant: finish.variant } } },
    undo: { type: 'paint', surface, finish: room.finishes[surface] }
  };
};

const applyAll = (room: Room, commands: readonly Command[], rules: Rules): Edit | Refused => {
  const undo: Command[] = [];
  let current = room;

  for (const command of commands) {
    const result = applyCommand(current, command, rules);

    if (isRefused(result)) {
      return result;
    }

    current = result.room;
    undo.unshift(result.undo);
  }

  return { room: current, undo: { type: 'batch', commands: undo } };
};

/** Applies a command if the rules allow it. The only way to change a room, in the browser as well as on the server. */
export const applyCommand = (room: Room, command: Command, rules: Rules): Edit | Refused => {
  switch (command.type) {
    case 'place':
      return place(room, command.item, rules);
    case 'move':
      return move(room, command.id, command.to, rules);
    case 'remove':
      return remove(room, command.id, rules);
    case 'recolour':
      return recolour(room, command.id, command.variant, rules);
    case 'paint':
      return paint(room, command.surface, command.finish, rules);
    case 'batch':
      return applyAll(room, command.commands, rules);
  }
};
