import { project } from '@cottage/art';
import {
  blockedTiles,
  findItem,
  isOnWall,
  isSameTile,
  lookUp,
  nearestFirst,
  seatsOf,
  type Catalogue,
  type FloorItem,
  type LiveAction,
  type Room,
  type Seat,
  type Tile
} from '@cottage/core';
import type { Hit, Stage } from '@cottage/render';

import { YOU } from './crowd.ts';

export interface PlayerOptions {
  stage: Stage;
  catalogue: Catalogue;
  room: () => Room;
  /** Lets the moth of the player do something. Returns whether that is possible. */
  act: (action: Exclude<LiveAction, { type: 'edit' }>) => boolean;
  isWalking: () => boolean;
  /** The player points at someone else, or at nobody */
  onMeet: (id: string | null) => void;
}

/** How far a tap is from a seat, in native pixels */
const distanceTo = (point: Hit['point'], { position, height }: Seat): number => {
  const seat = project(position.x, position.y, height);

  return Math.hypot(point.x - seat.x, point.y - seat.y);
};

/** Turns taps and the mouse into something for the moth of the player to do */
export class Player {
  readonly #options: PlayerOptions;
  /** Whether the tile where the moth is going is marked */
  #isMarked = false;

  constructor(options: PlayerOptions) {
    this.#options = options;
  }

  tap({ moth, item: id, tile, point }: Hit): void {
    const { catalogue, room, act, onMeet } = this.#options;

    this.#unmark();
    onMeet(moth === YOU ? null : moth);

    if (moth !== null) {
      act({ type: 'wave' });

      return;
    }

    const item = id === null ? undefined : findItem(room(), id);

    if (!item) {
      this.#walkTo(tile);

      return;
    }

    // A tap on the lamp is a tap on the table it stands on
    const host = (!isOnWall(item) && item.on !== undefined && findItem(room(), item.on)) || item;
    const type = isOnWall(host) ? undefined : lookUp(catalogue.furniture, host.type);
    const seats = type ? seatsOf(host as FloorItem, type).map((seat, index) => ({ seat, index })) : [];
    const [nearest] = nearestFirst(seats, ({ seat }) => distanceTo(point, seat));

    act(nearest ? { type: 'sit', seat: { item: host.id, index: nearest.index } } : { type: 'touch', item: host.id });
  }

  hover(hit: Hit | null): void {
    const { stage, onMeet } = this.#options;
    const isFree = hit?.tile && !hit.item && !hit.moth && !this.#isBlocked(hit.tile);

    this.#isMarked = false;
    stage.highlight(isFree ? hit.tile : null, hit?.item ?? null);
    onMeet(hit?.moth && hit.moth !== YOU ? hit.moth : null);
  }

  /** Runs on every frame */
  tick(): void {
    if (!this.#options.isWalking()) {
      this.#unmark();
    }
  }

  #unmark(): void {
    if (this.#isMarked) {
      this.#isMarked = false;
      this.#options.stage.highlight(null, null);
    }
  }

  /** Shows where it is going, because a touch screen has no pointer to show it */
  #walkTo(tile: Tile | null): void {
    if (tile && this.#options.act({ type: 'walk', to: tile })) {
      this.#isMarked = true;
      this.#options.stage.highlight(tile, null);
    }
  }

  #isBlocked(tile: Tile): boolean {
    const { room, catalogue } = this.#options;

    return blockedTiles(room(), catalogue).some((blocked) => isSameTile(blocked, tile));
  }
}
