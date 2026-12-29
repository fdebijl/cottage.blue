import { HALF_TILE_WIDTH, project, unproject, type ScreenPoint } from '@cottage/art';
import {
  checkSpot,
  defaultVariant,
  findItem,
  findSpot,
  findStep,
  findTurn,
  guestsOf,
  isOnWall,
  isSameSpot,
  isSameTile,
  lookUp,
  moveItem,
  rotateFootprint,
  spotOf,
  tilesOf,
  wallLength,
  type Command,
  type FloorItem,
  type FloorSpot,
  type Item,
  type Refusal,
  type Room,
  type Rules,
  type Spot,
  type Tile,
  type WallItem,
  type WallSpot
} from '@cottage/core';
import type { Hit, Stage } from '@cottage/render';

/** What the decorator needs from the rest of the game */
export interface Workshop {
  stage: Stage;
  rules: Rules;
  room: () => Room;
  /** Changes the room for real. Returns whether that was allowed. */
  run: (command: Command) => boolean;
  /** Tells the player why something is not possible */
  refuse: (reason: Refusal | 'no-space' | 'no-turn') => void;
  onSelect: (id: string | null) => void;
}

interface Drag {
  item: Item;
  /** Where the pointer went down, and which point of the item belongs to it. Both in native pixels. */
  start: ScreenPoint;
  base: ScreenPoint;
  /** Where the item is held now, and why it cannot stay there */
  spot: Spot;
  refusal: Refusal | null;
}

/** Height in native pixels at which something on a wall is held */
const GRIP = 60;

/** The arrow keys, in the direction in which they move things on the screen */
const ARROWS: Readonly<Record<string, Tile>> = {
  ArrowRight: { x: 1, y: 0 },
  ArrowLeft: { x: -1, y: 0 },
  ArrowDown: { x: 0, y: 1 },
  ArrowUp: { x: 0, y: -1 }
};

/** Both walls run down from the back corner, but the left one runs to the left */
const alongWall = ({ wall }: WallItem, { x, y }: Tile): Tile =>
  (wall === 'left' ? { x: 0, y: y - x } : { x: x + y, y: 0 });

const clamp = (value: number, max: number): number => Math.max(0, Math.min(max, value));

const createId = (): string =>
  Array.from(crypto.getRandomValues(new Uint8Array(8)), (byte) => byte.toString(16).padStart(2, '0')).join('');

/** Turns taps, drags and keys into commands while the player decorates */
export class Decorator {
  readonly #workshop: Workshop;
  #selected: string | null = null;
  #drag: Drag | null = null;

  constructor(workshop: Workshop) {
    this.#workshop = workshop;
  }

  /** Selects an item, or nothing. Puts back whatever is being dragged. */
  select(id: string | null): void {
    this.#cancelDrag();
    this.#selected = id !== null && findItem(this.#workshop.room(), id) ? id : null;
    this.#workshop.stage.select(this.#selected === null ? null : { id: this.#selected, isBlocked: false });
    this.#workshop.onSelect(this.#selected);
  }

  /** Lets go of an item that is no longer there, for example after an undo */
  refresh(): void {
    this.select(this.#selected);
  }

  hover(hit: Hit | null): void {
    this.#workshop.stage.highlight(null, hit?.item ?? null);
  }

  tap({ item }: Hit): void {
    this.select(item);
  }

  /** Returns whether there is something to drag */
  startDrag({ item: id, point }: Hit, isMouse: boolean): boolean {
    const { room, stage } = this.#workshop;
    const touched = id === null ? undefined : findItem(room(), id);

    if (!touched) {
      return false;
    }

    // A finger also has to be able to scroll a full room, so it only moves what was selected first
    const isSelected = touched.id === this.#selected || (!isOnWall(touched) && touched.on === this.#selected);

    if (!isMouse && !isSelected) {
      return false;
    }

    const item = isMouse ? touched : findItem(room(), this.#selected!)!;

    this.select(item.id);
    stage.highlight(null, null);
    this.#drag = { item, start: point, base: this.#baseOf(item), spot: spotOf(item), refusal: null };

    return true;
  }

  drag(point: ScreenPoint): void {
    if (!this.#drag) {
      return;
    }

    const { room, rules, stage } = this.#workshop;
    const { item, start, base } = this.#drag;
    const held = { x: base.x + point.x - start.x, y: base.y + point.y - start.y };
    const spot = isOnWall(item) ? this.#wallSpotAt(item, held) : this.#floorSpotAt(item, held);

    if (isSameSpot(spot, this.#drag.spot)) {
      return;
    }

    const refusal = checkSpot(room(), { id: item.id, type: item.type, variant: item.variant, ...spot }, rules.catalogue);

    this.#drag = { ...this.#drag, spot, refusal };
    stage.setRoom(moveItem(room(), item.id, spot, rules.catalogue)).catch(console.error);
    stage.select({ id: item.id, isBlocked: refusal !== null });
  }

  endDrag(isDropped: boolean): void {
    if (!this.#drag) {
      return;
    }

    const { item, spot, refusal } = this.#drag;

    if (!isDropped || refusal || isSameSpot(spot, spotOf(item))) {
      this.#cancelDrag();
      this.select(item.id);

      if (isDropped && refusal) {
        this.#workshop.refuse(refusal);
      }

      return;
    }

    if (!this.#workshop.run({ type: 'move', id: item.id, to: spot })) {
      this.#cancelDrag();
    }

    this.#drag = null;
  }

  /** Puts a new item in the nearest free place to the middle of the view, and selects it */
  add(type: string): void {
    const { room, rules, stage, run, refuse } = this.#workshop;
    const { furniture, fixtures } = rules.catalogue;
    const known = lookUp(furniture, type) ?? lookUp(fixtures, type);

    if (!known) {
      return;
    }

    const { width, depth } = room().size;
    const near = { x: clamp(stage.centre.x, width), y: clamp(stage.centre.y, depth) };
    const item = { id: createId(), type, variant: defaultVariant(known) };
    const spot = findSpot(room(), item, near, rules);

    if (!spot) {
      refuse('no-space');
    } else if (run({ type: 'place', item: { ...item, ...spot } })) {
      this.select(item.id);
    }
  }

  /** Selects an item of this type, or the next one, and brings it into view. Also reaches what is hidden. */
  selectNext(type: string): void {
    const placed = this.#workshop.room().items.filter((item) => item.type === type);
    const next = placed[(placed.findIndex(({ id }) => id === this.#selected) + 1) % placed.length];

    if (next) {
      this.select(next.id);
      this.#workshop.stage.lookAt(this.#baseOf(next));
    }
  }

  turn(): void {
    const { room, rules, run, refuse } = this.#workshop;
    const item = this.#item;

    if (!item || isOnWall(item)) {
      return;
    }

    const to = findTurn(room(), item, rules);

    if (to) {
      run({ type: 'move', id: item.id, to });
    } else {
      refuse('no-turn');
    }
  }

  recolour(variant: string): void {
    const item = this.#item;

    if (item && item.variant !== variant) {
      this.#workshop.run({ type: 'recolour', id: item.id, variant });
    }
  }

  putAway(): void {
    if (this.#item && this.#workshop.run({ type: 'remove', id: this.#item.id })) {
      this.select(null);
    }
  }

  /** Handles a key for the selected item. Returns whether it did something. */
  press(key: string): boolean {
    const { room, rules, run } = this.#workshop;
    const item = this.#item;

    if (key === 'Escape' && (this.#drag || item)) {
      this.select(this.#drag ? this.#selected : null);

      return true;
    }

    if (!item) {
      return false;
    }

    if (key === 'r' || key === 'R') {
      this.turn();

      return true;
    }

    if (key === 'Delete' || key === 'Backspace') {
      this.putAway();

      return true;
    }

    const arrow = ARROWS[key];

    if (!arrow) {
      return false;
    }

    const to = findStep(room(), item, isOnWall(item) ? alongWall(item, arrow) : arrow, rules);

    if (to) {
      run({ type: 'move', id: item.id, to });
    }

    return true;
  }

  get #item(): Item | undefined {
    return this.#selected === null ? undefined : findItem(this.#workshop.room(), this.#selected);
  }

  #cancelDrag(): void {
    if (this.#drag) {
      this.#drag = null;
      this.#workshop.stage.setRoom(this.#workshop.room()).catch(console.error);
    }
  }

  /** The point of an item that decides which tile it is over */
  #baseOf(item: Item): ScreenPoint {
    const { room, rules: { catalogue } } = this.#workshop;

    if (isOnWall(item)) {
      const middle = item.start + (lookUp(catalogue.fixtures, item.type)?.width ?? 0) / 2;

      return item.wall === 'left' ? project(0, middle, GRIP) : project(middle, 0, GRIP);
    }

    const { width, depth } = this.#sizeOf(item);
    const host = item.on === undefined ? undefined : findItem(room(), item.on);
    const height = host && lookUp(catalogue.furniture, host.type)?.surface;

    return project(item.x + width / 2, item.y + depth / 2, height ?? 0);
  }

  #sizeOf(item: FloorItem): { width: number; depth: number } {
    const type = lookUp(this.#workshop.rules.catalogue.furniture, item.type);

    return type ? rotateFootprint(type.footprint, item.rotation) : { width: 1, depth: 1 };
  }

  /** The walls meet in the middle of the drawing, so that decides which of them is meant */
  #wallSpotAt(item: WallItem, { x }: ScreenPoint): WallSpot {
    const { room, rules: { catalogue } } = this.#workshop;
    const wall = x < 0 ? 'left' : 'right';
    const width = lookUp(catalogue.fixtures, item.type)?.width ?? 0;
    const along = Math.abs(x) / HALF_TILE_WIDTH;

    return { wall, start: clamp(Math.round(along - width / 2), wallLength(room().size, wall) - width) };
  }

  /** Looks for a table under a small item first, because its top is drawn higher than the floor */
  #floorSpotAt(item: FloorItem, held: ScreenPoint): FloorSpot {
    const { room, rules: { catalogue } } = this.#workshop;
    const { size, items } = room();
    const { width, depth } = this.#sizeOf(item);

    const originAt = (height: number): Tile => {
      const { x, y } = unproject(held, height);

      return {
        x: clamp(Math.round(x - width / 2), size.width - width),
        y: clamp(Math.round(y - depth / 2), size.depth - depth)
      };
    };

    if (lookUp(catalogue.furniture, item.type)?.isSmall && !guestsOf(room(), item.id).length) {
      const hosts = items
        .filter((host): host is FloorItem => !isOnWall(host) && host.on === undefined && host.id !== item.id)
        // The one in front covers the others
        .toSorted((a, b) => b.x + b.y - a.x - a.y);

      for (const host of hosts) {
        const surface = lookUp(catalogue.furniture, host.type)?.surface;
        const origin = surface == null ? null : originAt(surface);

        if (origin && tilesOf(host, catalogue).some((tile) => isSameTile(tile, origin))) {
          return { ...origin, rotation: item.rotation, on: host.id };
        }
      }
    }

    return { ...originAt(0), rotation: item.rotation };
  }
}
