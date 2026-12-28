import { MOTH_BODIES, project, type MothLook } from '@cottage/art';
import { coveredTiles, facingStep, findPath, isInRoom, tileAt, type Tile } from '@cottage/core';
import {
  seatsOf,
  Stage,
  type CameraMode,
  type Hit,
  type RevealSettings,
  type SceneItem,
  type Seat
} from '@cottage/render';

import { furniture } from './furniture.ts';
import { CROWD, layOutRoom, PLAYER_START } from './layout.ts';
import { Walker } from './walker.ts';

export interface Settings {
  look: MothLook;
  sofaColour: string;
  camera: CameraMode;
  reveal: RevealSettings;
  isCrowded: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  look: { body: 'luna', palette: MOTH_BODIES.luna.palette, hat: null, held: 'mug' },
  sofaColour: 'russet',
  camera: 'auto',
  reveal: { moth: 'fade', furniture: 'off' },
  isCrowded: false
};

const PLAYER = 'you';

const NEIGHBOURS: readonly Tile[] = [{ x: 0, y: 1 }, { x: 1, y: 0 }, { x: 0, y: -1 }, { x: -1, y: 0 }];

const keyOf = ({ x, y }: Tile): string => `${x},${y}`;

/** How far a tap is from a seat, in native pixels */
const distanceTo = (point: Hit['point'], { position, height }: Seat): number => {
  const seat = project(position.x, position.y, height);

  return Math.hypot(point.x - seat.x, point.y - seat.y);
};

const add = (a: Tile, b: Tile): Tile => ({ x: a.x + b.x, y: a.y + b.y });

/** A room to try the renderer in. Its rules move to the room model and the server in phases 2 and 3. */
export class TestRoom {
  readonly #stage: Stage;
  readonly #player = new Walker(PLAYER, PLAYER_START);
  readonly #crowd = new Map<string, Walker>();
  #settings: Settings = DEFAULT_SETTINGS;
  #scene = layOutRoom(DEFAULT_SETTINGS.sofaColour);
  #blocked = new Set<string>();

  static async create(container: HTMLElement): Promise<TestRoom> {
    const room = new TestRoom(await Stage.create(container, furniture));

    await room.#open();

    return room;
  }

  private constructor(stage: Stage) {
    this.#stage = stage;
    stage.events.onFrame = (seconds) => this.#tick(seconds);
    stage.events.onTap = (hit) => this.#tap(hit);
    stage.events.onHover = (hit) =>
      stage.highlight(hit && !hit.item && hit.tile && !this.#isBlocked(hit.tile) ? hit.tile : null, hit?.item ?? null);
  }

  get stats(): Stage['stats'] {
    return this.#stage.stats;
  }

  async apply(settings: Settings): Promise<void> {
    const previous = this.#settings;

    this.#settings = settings;
    this.#stage.setCameraMode(settings.camera);
    this.#stage.setReveal(settings.reveal);

    await Promise.all([
      settings.look !== previous.look && this.#stage.setMoth(PLAYER, settings.look, this.#player.state),
      settings.sofaColour !== previous.sofaColour && this.#furnish(settings.sofaColour),
      settings.isCrowded !== previous.isCrowded && this.#setCrowd(settings.isCrowded)
    ]);
  }

  async #open(): Promise<void> {
    const { look, sofaColour } = this.#settings;

    this.#stage.follow(PLAYER);
    await Promise.all([this.#furnish(sofaColour), this.#stage.setMoth(PLAYER, look, this.#player.state)]);
  }

  async #furnish(sofaColour: string): Promise<void> {
    this.#scene = layOutRoom(sofaColour);
    this.#blocked = new Set(this.#scene.items.filter(({ on }) => !on).flatMap((item) => this.#tilesOf(item)).map(keyOf));
    await this.#stage.setScene(this.#scene);
  }

  async #setCrowd(isCrowded: boolean): Promise<void> {
    if (!isCrowded) {
      this.#crowd.forEach(({ id }) => this.#stage.removeMoth(id));
      this.#crowd.clear();

      return;
    }

    await Promise.all(CROWD.map(async ({ id, tile, look }) => {
      const walker = new Walker(id, tile);

      this.#crowd.set(id, walker);
      await this.#stage.setMoth(id, look, walker.state);
    }));
  }

  #tick(seconds: number): void {
    for (const walker of this.#crowd.values()) {
      if (!walker.isWalking && !walker.seat && Math.random() < seconds / 2) {
        const { width, depth } = this.#scene.shell.size;

        this.#send(walker, { x: Math.floor(Math.random() * width), y: Math.floor(Math.random() * depth) });
      }
    }

    for (const walker of [this.#player, ...this.#crowd.values()]) {
      if (walker.tick(seconds)) {
        this.#stage.setMothState(walker.id, walker.state);
      }
    }
  }

  #tap(hit: Hit): void {
    if (hit.moth === PLAYER) {
      this.#stage.interact(PLAYER);

      return;
    }

    const item = this.#scene.items.find(({ id }) => id === hit.item);

    if (!item) {
      // Shows where it is going, because a touch screen has no pointer to show it
      if (
        hit.tile
        && this.#send(this.#player, hit.tile, () => this.#stage.highlight(null, null))
        && this.#player.isWalking
      ) {
        this.#stage.highlight(hit.tile, null);
      }

      return;
    }

    const host = this.#scene.items.find(({ id }) => id === item.on) ?? item;

    if (furniture.manifest.furniture[host.type]?.seats.length) {
      this.#sitDown(host, hit);
    } else {
      this.#visit(host);
    }
  }

  /** Walks to a tile, and gets up first if needed. Returns whether there is a way. */
  #send(walker: Walker, tile: Tile, onArrival: (() => void) | null = null): boolean {
    const start = walker.seat ? this.#besideSeat(walker) : walker.tile;
    const path = start && findPath(this.#scene.shell.size, start, tile, (other) => this.#isBlocked(other));

    if (!path) {
      return false;
    }

    if (walker === this.#player) {
      // It may have been on its way to another tile
      this.#stage.highlight(null, null);
    }

    if (walker.seat) {
      walker.standUp(start);
    }

    walker.walk(path, onArrival);
    this.#stage.setMothState(walker.id, walker.state);

    return true;
  }

  #sitDown(item: SceneItem, { point }: Hit): void {
    const asset = furniture.manifest.furniture[item.type]!;
    const walker = this.#player;

    const free = seatsOf(item, asset)
      .map((seat, index) => ({ ...seat, index, distance: distanceTo(point, seat) }))
      .filter(({ index }) => ![...this.#crowd.values()].some(({ seat }) => seat?.item === item.id && seat.index === index))
      .toSorted((a, b) => a.distance - b.distance);

    for (const { position, direction, index } of free) {
      if (walker.seat?.item === item.id && walker.seat.index === index) {
        return;
      }

      const sit = (): void => {
        walker.sit({ item: item.id, index }, direction);
        this.#stage.setMothState(walker.id, walker.state);
      };

      if (this.#around(tileAt(position), item).some((tile) => this.#send(walker, tile, sit))) {
        return;
      }
    }
  }

  /** Walks up to an item and touches it */
  #visit(item: SceneItem): void {
    const tiles = this.#tilesOf(item);
    const size = this.#scene.shell.size;
    const from = this.#player.seat ? this.#besideSeat(this.#player) : this.#player.tile;

    if (!from) {
      return;
    }

    const [nearest] = tiles
      .flatMap((touched) => NEIGHBOURS.map((step) => ({ touched, tile: add(touched, step) })))
      .map((option) => ({ ...option, path: findPath(size, from, option.tile, (tile) => this.#isBlocked(tile)) }))
      .filter(({ path, tile }) => path && !this.#isBlocked(tile))
      .toSorted((a, b) => a.path!.length - b.path!.length);

    if (nearest) {
      this.#send(this.#player, nearest.tile, () => {
        this.#player.face(nearest.touched);
        this.#stage.setMothState(PLAYER, this.#player.state);
        this.#stage.interact(PLAYER);
      });
    }
  }

  /** Free tiles next to a seat, starting with the one in front of it */
  #around(seat: Tile, { rotation }: SceneItem): Tile[] {
    return [facingStep(rotation), ...NEIGHBOURS]
      .map((step) => add(seat, step))
      .filter((tile) => isInRoom(this.#scene.shell.size, tile) && !this.#isBlocked(tile));
  }

  #besideSeat({ seat, position }: Walker): Tile | null {
    const item = this.#scene.items.find(({ id }) => id === seat?.item);
    const place = item && seatsOf(item, furniture.manifest.furniture[item.type]!)[seat!.index];

    return item && place ? this.#around(tileAt(place.position), item)[0] ?? null : tileAt(position);
  }

  #tilesOf(item: SceneItem): Tile[] {
    const asset = furniture.manifest.furniture[item.type];

    return asset ? coveredTiles(item, asset.footprint, item.rotation) : [];
  }

  #isBlocked(tile: Tile): boolean {
    return this.#blocked.has(keyOf(tile));
  }
}
