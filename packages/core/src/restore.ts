import { defaultVariant, hasVariant, lookUp, type Coloured } from './catalogue.ts';
import { applyCommand, isRefused, type Rules } from './command.ts';
import { isRoomSize, type RoomSize } from './grid.ts';
import { findSpot } from './placement.ts';
import { doorTiles, findItem, isOnWall, SURFACES, type Finish, type Finishes, type Item, type Room, type Surface, type Wall } from './room.ts';
import type { Rotation } from './rotation.ts';

type Fields = Readonly<Record<string, unknown>>;

const isFields = (value: unknown): value is Fields => typeof value === 'object' && value !== null;

const readSize = (value: unknown): RoomSize | null => {
  if (!isFields(value)) {
    return null;
  }

  const size = { width: value.width as number, depth: value.depth as number };

  return isRoomSize(size) ? size : null;
};

/** Colours can disappear from the catalogue, which should not take the furniture away too */
const readVariant = (type: Coloured, variant: unknown): string =>
  (hasVariant(type, variant as string) ? variant as string : defaultVariant(type));

const readFinish = (value: unknown, types: Readonly<Record<string, Coloured>>): Finish | null => {
  const type = isFields(value) && typeof value.type === 'string' ? lookUp(types, value.type) : undefined;

  return type ? { type: (value as Fields).type as string, variant: readVariant(type, (value as Fields).variant) } : null;
};

const readItem = (value: unknown, { catalogue }: Rules): Item | null => {
  if (!isFields(value) || typeof value.id !== 'string' || typeof value.type !== 'string') {
    return null;
  }

  const { id, type: name, wall, start, x, y, rotation, on } = value as Fields & { id: string; type: string };
  const type = lookUp<Coloured>(catalogue.furniture, name) ?? lookUp<Coloured>(catalogue.fixtures, name);

  if (!type) {
    return null;
  }

  const belonging = { id, type: name, variant: readVariant(type, value.variant) };

  // Whether the numbers make sense is up to the rules
  return wall === undefined
    ? {
      ...belonging,
      x: x as number,
      y: y as number,
      rotation: rotation as Rotation,
      ...(typeof on === 'string' && { on })
    }
    : { ...belonging, wall: wall as Wall, start: start as number };
};

/** Doors first, because nothing may stand in front of them, and tables before the lamps that stand on them */
const orderOf = (item: Item): number => (isOnWall(item) ? 0 : item.on === undefined ? 1 : 2);

/** Gives a room without a door a new one if there is space for it, because no command can take the last door away */
const addDoor = (room: Room, rules: Rules): Room => {
  const [name, type] = Object.entries(rules.catalogue.fixtures).find(([, { kind }]) => kind === 'door') ?? [];

  if (!name || !type || doorTiles(room, rules.catalogue).length) {
    return room;
  }

  let id = 'door';

  while (findItem(room, id)) {
    id += '-new';
  }

  const door = { id, type: name, variant: defaultVariant(type) };
  const spot = findSpot(room, door, { x: room.size.width / 2, y: 0 }, rules);
  const result = spot && applyCommand(room, { type: 'place', item: { ...door, ...spot } }, rules);

  return result && !isRefused(result) ? result.room : room;
};

/**
 * Rebuilds a room from data that may be damaged, outdated or made up, by following the same rules as a player. Leaves out
 * whatever is not allowed, and returns how many items that were. Returns null if there is no room in it at all.
 */
export const restoreRoom = (value: unknown, fallback: Finishes, rules: Rules): { room: Room; lost: number } | null => {
  const size = isFields(value) ? readSize(value.size) : null;

  if (!isFields(value) || !size || !Array.isArray(value.items)) {
    return null;
  }

  const saved = isFields(value.finishes) ? value.finishes : {};
  const finishes = Object.fromEntries((Object.keys(SURFACES) as Surface[]).map((surface) =>
    [surface, readFinish(saved[surface], rules.catalogue.finishes[SURFACES[surface]]) ?? fallback[surface]])) as Finishes;

  const items = value.items
    .map((item) => readItem(item, rules))
    .filter((item) => item !== null)
    .toSorted((a, b) => orderOf(a) - orderOf(b));

  const room = items.reduce<Room>((current, item) => {
    const result = applyCommand(current, { type: 'place', item }, rules);

    return isRefused(result) ? current : result.room;
  }, { size, finishes, items: [] });

  return { room: addDoor(room, rules), lost: value.items.length - room.items.length };
};
