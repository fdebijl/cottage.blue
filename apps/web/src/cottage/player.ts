import { project, type AssetManifest, type MothLook } from '@cottage/art';
import {
  blockedTiles,
  centreOf,
  doorTiles,
  facingStep,
  findItem,
  findPath,
  isInRoom,
  isOnWall,
  isSameTile,
  tileAt,
  tilesOf,
  type FloorItem,
  type Item,
  type Room,
  type Tile
} from '@cottage/core';
import { seatsOf, type Hit, type Seat, type Stage } from '@cottage/render';

import { Walker } from './walker.ts';

const ID = 'you';

const NEIGHBOURS: readonly Tile[] = [{ x: 0, y: 1 }, { x: 1, y: 0 }, { x: 0, y: -1 }, { x: -1, y: 0 }];

const add = (a: Tile, b: Tile): Tile => ({ x: a.x + b.x, y: a.y + b.y });

/** How far a tap is from a seat, in native pixels */
const distanceTo = (point: Hit['point'], { position, height }: Seat): number => {
  const seat = project(position.x, position.y, height);

  return Math.hypot(point.x - seat.x, point.y - seat.y);
};

/** The moth of the player. The server takes over most of its rules once there is multiplayer. */
export class Player {
  readonly #stage: Stage;
  readonly #furniture: AssetManifest['furniture'];
  readonly #walker: Walker;
  #room: Room;
  #blocked: readonly Tile[] = [];

  /** Starts in front of the door */
  constructor(stage: Stage, { furniture }: AssetManifest, room: Room) {
    this.#stage = stage;
    this.#furniture = furniture;
    this.#room = room;
    this.#blocked = blockedTiles(room, stage.catalogue);
    this.#walker = new Walker(ID, doorTiles(room, stage.catalogue)[0] ?? this.#freeTiles({ x: 0, y: 0 })[0] ?? { x: 0, y: 0 });
    stage.follow(ID);
  }

  async setLook(look: MothLook): Promise<void> {
    await this.#stage.setMoth(ID, look, this.#walker.state);
  }

  /** Walks from the door towards the middle of the room */
  enter(): void {
    const { width, depth } = this.#room.size;
    const middle = { x: Math.floor(width / 2), y: Math.floor(depth / 2) };

    this.#freeTiles(middle).some((tile) => this.#send(tile));
  }

  tick(seconds: number): void {
    if (this.#walker.tick(seconds)) {
      this.#update();
    }
  }

  /** Stops walking, because the room is about to change */
  halt(): void {
    this.#walker.halt();
    this.#stage.highlight(null, null);
  }

  /** Gets out of the way if there is something new where the moth is or where it is going, and up if its seat is gone */
  setRoom(room: Room): void {
    const walker = this.#walker;
    const before = this.#seat;

    this.#room = room;
    this.#blocked = blockedTiles(room, this.#stage.catalogue);

    if (walker.seat) {
      const seat = this.#seat;

      if (seat) {
        walker.direction = seat.direction;
      } else {
        walker.standUp(before ? tileAt(before.position) : walker.tile);
      }
    }

    if (!walker.seat && [walker.tile, ...walker.path].some((tile) => this.#isBlocked(tile))) {
      const free = this.#freeTiles(walker.tile);

      // Jumps if it is locked in
      if (!free.some((tile) => this.#send(tile)) && free[0]) {
        walker.standUp(free[0]);
      }
    }

    this.#update();
  }

  hover(hit: Hit | null): void {
    const isFree = hit?.tile && !hit.item && !this.#isBlocked(hit.tile);

    this.#stage.highlight(isFree ? hit.tile : null, hit?.item ?? null);
  }

  tap(hit: Hit): void {
    if (hit.moth === ID) {
      this.#stage.interact(ID);

      return;
    }

    const item = hit.item === null ? undefined : findItem(this.#room, hit.item);

    if (!item) {
      this.#walkTo(hit.tile);

      return;
    }

    // A tap on the lamp is a tap on the table it stands on
    const host = (!isOnWall(item) && item.on !== undefined && findItem(this.#room, item.on)) || item;

    if (!isOnWall(host) && this.#furniture[host.type]?.seats.length) {
      this.#sitDown(host, hit);
    } else {
      this.#touch(host);
    }
  }

  #walkTo(tile: Tile | null): void {
    // Shows where it is going, because a touch screen has no pointer to show it
    if (tile && this.#send(tile, () => this.#stage.highlight(null, null)) && this.#walker.isWalking) {
      this.#stage.highlight(tile, null);
    }
  }

  /** Walks to a tile, and gets up first if needed. Returns whether there is a way. */
  #send(tile: Tile, onArrival: (() => void) | null = null): boolean {
    const walker = this.#walker;
    const start = this.#start;
    const path = start && findPath(this.#room.size, start, tile, (other) => this.#isBlocked(other));

    if (!path) {
      return false;
    }

    // It may have been on its way to another tile
    this.#stage.highlight(null, null);

    if (walker.seat) {
      walker.standUp(start);
    }

    // It may have been halfway to another tile, so it also has to walk to the middle of its own
    walker.walk(path.length ? path : [start], onArrival);
    this.#update();

    return true;
  }

  #sitDown(item: FloorItem, { point }: Hit): void {
    const seats = seatsOf(item, this.#furniture[item.type]!)
      .map((seat, index) => ({ ...seat, index }))
      .toSorted((a, b) => distanceTo(point, a) - distanceTo(point, b));

    for (const { position, direction, index } of seats) {
      if (this.#walker.seat?.item === item.id && this.#walker.seat.index === index) {
        return;
      }

      const sit = (): void => {
        this.#walker.sit({ item: item.id, index }, direction);
        this.#update();
      };

      if (this.#beside(tileAt(position), item).some((tile) => this.#send(tile, sit))) {
        return;
      }
    }
  }

  /** Walks up to an item and touches it */
  #touch(item: Item): void {
    const start = this.#start;
    const tiles = tilesOf(item, this.#stage.catalogue);

    const places = isOnWall(item)
      ? tiles.map((tile) => ({ tile, touched: add(tile, item.wall === 'left' ? { x: -1, y: 0 } : { x: 0, y: -1 }) }))
      : tiles.flatMap((touched) => NEIGHBOURS.map((step) => ({ touched, tile: add(touched, step) })));

    const [nearest] = places
      .filter(({ tile }) => !this.#isBlocked(tile))
      .flatMap((place) => {
        const path = start && findPath(this.#room.size, start, place.tile, (tile) => this.#isBlocked(tile));

        return path ? [{ ...place, distance: path.length }] : [];
      })
      .toSorted((a, b) => a.distance - b.distance);

    if (nearest) {
      this.#send(nearest.tile, () => {
        this.#walker.face(nearest.touched);
        this.#update();
        this.#stage.interact(ID);
      });
    }
  }

  /** The seat it is on, if that exists */
  get #seat(): Seat | null {
    const { seat } = this.#walker;
    const item = seat && findItem(this.#room, seat.item);
    const asset = item && this.#furniture[item.type];

    return item && !isOnWall(item) && asset ? seatsOf(item, asset)[seat.index] ?? null : null;
  }

  /** Where it would start walking, or null if it cannot get off its seat */
  get #start(): Tile | null {
    const { seat, tile } = this.#walker;
    const place = this.#seat;
    const item = seat && findItem(this.#room, seat.item);

    return place && item ? this.#beside(tileAt(place.position), item as FloorItem)[0] ?? null : tile;
  }

  /** Free tiles next to a seat, starting with the one in front of it */
  #beside(seat: Tile, { rotation }: FloorItem): Tile[] {
    return [facingStep(rotation), ...NEIGHBOURS]
      .map((step) => add(seat, step))
      .filter((tile) => isInRoom(this.#room.size, tile) && !this.#isBlocked(tile));
  }

  /** Every tile without furniture, starting with the nearest one */
  #freeTiles(near: Tile): Tile[] {
    const { width, depth } = this.#room.size;
    const { x, y } = centreOf(near);
    const distance = (tile: Tile): number => Math.hypot(centreOf(tile).x - x, centreOf(tile).y - y);

    return Array.from({ length: width * depth }, (_, index) => ({ x: index % width, y: Math.floor(index / width) }))
      .filter((tile) => !this.#isBlocked(tile))
      .toSorted((a, b) => distance(a) - distance(b));
  }

  #isBlocked(tile: Tile): boolean {
    return this.#blocked.some((blocked) => isSameTile(blocked, tile));
  }

  #update(): void {
    this.#stage.setMothState(ID, this.#walker.state);
  }
}
