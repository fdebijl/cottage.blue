import { lookUp, type Catalogue } from './catalogue.ts';
import { addTiles, everyTile, isInRoom, isSameTile, nearestFirst, type Tile } from './grid.ts';
import { explore } from './path.ts';
import { blockedTiles, findItem, isOnWall, tilesOf, type FloorItem, type Item, type Room } from './room.ts';
import { facingStep } from './rotation.ts';
import { findSeat, isSameSeat, seatsOf, type SeatReference } from './seats.ts';
import { centreOf, distanceBetween, tileAt, walkAlong, type Position } from './walk.ts';

const TILES_PER_SECOND = 2.6;

const NEIGHBOURS: readonly Tile[] = [{ x: 0, y: 1 }, { x: 1, y: 0 }, { x: 0, y: -1 }, { x: -1, y: 0 }];

/** What a moth does as soon as it arrives */
export type Errand =
  | { type: 'sit'; seat: SeatReference }
  | { type: 'touch'; item: string; facing: Tile };

/**
 * Where a moth is and where it is going. Everyone who knows this can work out where it will be later, so it only has to
 * be sent when a moth changes its mind. Never changed in place.
 */
export interface Moth {
  position: Position;
  /** The way it looks, as a step on the grid */
  facing: Tile;
  /** The tiles it still has to cross */
  path: readonly Tile[];
  errand: Errand | null;
  /** Where it sits, or null if it is on the floor */
  seat: SeatReference | null;
}

/** Everything a player can tell their moth to do that takes it somewhere */
export type MothAction =
  | { type: 'walk'; to: Tile }
  | { type: 'sit'; seat: SeatReference }
  | { type: 'touch'; item: string };

/** What a moth has to take into account */
export interface Surroundings {
  room: Room;
  catalogue: Catalogue;
  /** They can walk through each other, but do not stop in the same place */
  others: readonly Moth[];
}

export const createMoth = (tile: Tile): Moth =>
  ({ position: centreOf(tile), facing: { x: 1, y: 1 }, path: [], errand: null, seat: null });

/** The tile where it is, or where it will be */
const destinationOf = ({ position, path }: Moth): Tile => path.at(-1) ?? tileAt(position);

/** The seat it is on, or on its way to */
const seatOf = ({ seat, errand }: Moth): SeatReference | null => seat ?? (errand?.type === 'sit' ? errand.seat : null);

/** Whether two moths end up in the same place, even if one of them is there already */
export const hasSameGoal = (a: Moth, b: Moth): boolean => {
  const [seat, other] = [seatOf(a), seatOf(b)];

  return seat && other ? isSameSeat(seat, other) : !seat && !other && isSameTile(destinationOf(a), destinationOf(b));
};

/** Moves a moth along its path, and lets it do what it came for once it is there */
export const advance = (moth: Moth, seconds: number, room: Room, catalogue: Catalogue): Moth => {
  if (!moth.path.length) {
    return moth;
  }

  const { errand } = moth;
  const { position, path, heading } = walkAlong(moth.position, moth.path, seconds * TILES_PER_SECOND);
  const facing = heading ?? moth.facing;

  if (path.length) {
    return { ...moth, position, facing, path };
  }

  const seat = errand?.type === 'sit' ? findSeat(room, errand.seat, catalogue) : null;

  return seat
    ? { position: seat.position, facing: seat.facing, path, errand: null, seat: seatOf(moth) }
    : { position, facing: errand?.type === 'touch' ? errand.facing : facing, path, errand: null, seat: null };
};

/** Works out where one moth can go. Only looks around once, however many places it considers. */
const survey = (moth: Moth, { room, catalogue, others }: Surroundings) => {
  const keyOf = ({ x, y }: Tile): string => `${x},${y}`;
  const blocked = new Set(blockedTiles(room, catalogue).map(keyOf));
  const taken = new Set(others.filter((other) => !seatOf(other)).map((other) => keyOf(destinationOf(other))));

  const isBlocked = (tile: Tile): boolean => blocked.has(keyOf(tile));
  const isTaken = (tile: Tile): boolean => taken.has(keyOf(tile));

  /** Free tiles next to a seat, starting with the one in front of it */
  const besideSeat = (seat: Position, { rotation }: FloorItem): Tile[] =>
    [facingStep(rotation), ...NEIGHBOURS]
      .map((step) => addTiles(tileAt(seat), step))
      .filter((tile) => isInRoom(room.size, tile) && !isBlocked(tile));

  /** Where it would start walking, or null if it cannot get off its seat */
  const findStart = (): Tile | null => {
    const seat = moth.seat && findSeat(room, moth.seat, catalogue);

    return seat
      ? besideSeat(seat.position, findItem(room, moth.seat!.item) as FloorItem)[0] ?? null
      : tileAt(moth.position);
  };

  const start = findStart();
  let explored: ReturnType<typeof explore> | null = null;

  const pathTo = (tile: Tile): Tile[] | null => {
    // Only when it is needed, because most changes in a room are in nobody's way
    explored ??= start ? explore(room.size, start, isBlocked) : () => null;

    return explored(tile);
  };

  const send = (tile: Tile, errand: Errand | null = null): Moth | null => {
    const path = pathTo(tile);

    return path && start && {
      position: moth.seat ? centreOf(start) : moth.position,
      facing: moth.facing,
      // It may be halfway to another tile, so it also has to walk to the middle of its own
      path: path.length ? path : [start],
      errand,
      seat: null
    };
  };

  return {
    isBlocked,
    isTaken,
    pathTo,
    besideSeat,
    send,
    /** Every tile where it could stand, starting with the nearest one */
    freeTiles: (near: Tile): Tile[] =>
      nearestFirst(
        everyTile(room.size).filter((tile) => !isBlocked(tile) && !isTaken(tile)),
        (tile) => distanceBetween(tile, near)
      )
  };
};

type Survey = ReturnType<typeof survey>;

/** Returns the first outcome that is not null */
const firstOf = <T, R>(options: readonly T[], attempt: (option: T) => R | null): R | null => {
  for (const option of options) {
    const outcome = attempt(option);

    if (outcome !== null) {
      return outcome;
    }
  }

  return null;
};

/** Stops next to whoever is already on the tile */
const walkTo = (tile: Tile, { isBlocked, isTaken, freeTiles, send }: Survey): Moth | null => {
  if (isBlocked(tile)) {
    return null;
  }

  return (isTaken(tile) ? firstOf(freeTiles(tile), (free) => send(free)) : null) ?? send(tile);
};

/** Walks up to an item and touches it. Touches the table if there is a table under it. */
const touch = (id: string, { room, catalogue }: Surroundings, { isBlocked, isTaken, pathTo, send }: Survey): Moth | null => {
  const touched = findItem(room, id);
  const item: Item | undefined = (touched && !isOnWall(touched) && touched.on !== undefined && findItem(room, touched.on))
    || touched;

  if (!item) {
    return null;
  }

  const places = tilesOf(item, catalogue).flatMap((covered) => (isOnWall(item)
    ? [{ tile: covered, facing: item.wall === 'left' ? { x: -1, y: 0 } : { x: 0, y: -1 } }]
    : NEIGHBOURS.map((facing) => ({ tile: { x: covered.x - facing.x, y: covered.y - facing.y }, facing }))));

  const reachable = places.flatMap((place) => {
    const path = isBlocked(place.tile) || isTaken(place.tile) ? null : pathTo(place.tile);

    return path ? [{ ...place, distance: path.length }] : [];
  });

  const [nearest] = nearestFirst(reachable, ({ distance }) => distance);

  return nearest ? send(nearest.tile, { type: 'touch', item: item.id, facing: nearest.facing }) : null;
};

/** Sits down on a seat, or on the nearest one of the same item that is free */
const sitDown = (moth: Moth, wanted: SeatReference, surroundings: Surroundings, found: Survey): Moth | null => {
  const { room, catalogue, others } = surroundings;
  const item = findItem(room, wanted.item);
  const type = item && !isOnWall(item) ? lookUp(catalogue.furniture, item.type) : undefined;
  const seats = type ? seatsOf(item as FloorItem, type) : [];
  const first = seats[wanted.index];

  if (!first) {
    return null;
  }

  const free = seats
    .map(({ position }, index) => ({ position, seat: { item: wanted.item, index } }))
    .filter(({ seat }) => !others.some((other) => {
      const taken = seatOf(other);

      return taken !== null && isSameSeat(taken, seat);
    }));

  return firstOf(nearestFirst(free, ({ position }) => distanceBetween(position, first.position)), ({ position, seat }) =>
    (moth.seat && isSameSeat(moth.seat, seat)
      ? moth
      : firstOf(found.besideSeat(position, item as FloorItem), (tile) => found.send(tile, { type: 'sit', seat }))))
    // Everything is taken, but it can still go and stand there
    ?? touch(wanted.item, surroundings, found);
};

const direct = (moth: Moth, action: MothAction, surroundings: Surroundings, found: Survey): Moth | null => {
  switch (action.type) {
    case 'walk':
      return walkTo(action.to, found);
    case 'sit':
      return sitDown(moth, action.seat, surroundings, found);
    case 'touch':
      return touch(action.item, surroundings, found);
  }
};

/** Sends a moth somewhere, and gets it up first if needed. Returns null if it cannot get there. */
export const directMoth = (moth: Moth, action: MothAction, surroundings: Surroundings): Moth | null =>
  direct(moth, action, surroundings, survey(moth, surroundings));

/**
 * Sends a moth to the nearest free place to a tile that it can reach, and rather not right next to someone else, because
 * moths are a little wider than a tile. It stays where it is if there is no such place.
 */
export const directNear = (moth: Moth, tile: Tile, surroundings: Surroundings): Moth => {
  const { freeTiles, send } = survey(moth, surroundings);
  const free = freeTiles(tile);
  const isCrowded = (place: Tile): boolean =>
    surroundings.others.some((other) => distanceBetween(destinationOf(other), place) < 2);

  return firstOf([...free.filter((place) => !isCrowded(place)), ...free], (place) => send(place)) ?? moth;
};

/**
 * Lets a moth deal with a change in the room: it rides along on its seat, walks around what is in its way, and gets out
 * from under new furniture. Returns the same moth if the change does not concern it.
 */
export const settleMoth = (moth: Moth, before: Room, surroundings: Surroundings): Moth => {
  const { room, catalogue } = surroundings;
  const seat = moth.seat && findSeat(room, moth.seat, catalogue);

  if (seat) {
    const { position, facing } = seat;

    return isSameTile(position, moth.position) && isSameTile(facing, moth.facing) ? moth : { ...moth, position, facing };
  }

  // Without its seat, it stands where the seat was
  const standing = moth.seat ? { ...moth, position: centreOf(tileAt(moth.position)), seat: null } : moth;
  const { errand, path } = standing;
  const tile = tileAt(standing.position);
  const found = survey(standing, surroundings);
  const goal = errand && (errand.type === 'sit' ? errand.seat.item : errand.item);
  const hasGoalChanged = goal !== null && findItem(before, goal) !== findItem(room, goal);

  if (!hasGoalChanged && ![tile, ...path].some(found.isBlocked)) {
    return standing;
  }

  const again = direct(standing, errand ?? { type: 'walk', to: destinationOf(standing) }, surroundings, found);

  if (again) {
    return again;
  }

  if (!found.isBlocked(tile)) {
    return { ...standing, path: path.length ? [tile] : [], errand: null };
  }

  const free = found.freeTiles(tile);

  return firstOf(free, (nearest) => found.send(nearest))
    // Jumps if it is locked in
    ?? { ...standing, position: centreOf(free[0] ?? tile), path: [], errand: null };
};
