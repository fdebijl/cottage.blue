import { directionOf, type Direction } from '@cottage/art';
import { centreOf, tileAt, walkAlong, type Position, type Tile } from '@cottage/core';
import type { MothState, SeatReference } from '@cottage/render';

const TILES_PER_SECOND = 2.6;

/** Moves one moth around until multiplayer takes over */
export class Walker {
  readonly id: string;
  position: Position;
  direction: Direction = 's';
  seat: SeatReference | null = null;
  #path: readonly Tile[] = [];
  #onArrival: (() => void) | null = null;

  constructor(id: string, tile: Tile) {
    this.id = id;
    this.position = centreOf(tile);
  }

  get tile(): Tile {
    return tileAt(this.position);
  }

  get isWalking(): boolean {
    return this.#path.length > 0;
  }

  get path(): readonly Tile[] {
    return this.#path;
  }

  get state(): MothState {
    const { position, direction, isWalking, seat } = this;

    return { position, direction, isWalking, seat, isAway: false };
  }

  walk(path: readonly Tile[], onArrival: (() => void) | null = null): void {
    this.#path = path;
    this.#onArrival = onArrival;

    if (!path.length) {
      this.#arrive();
    }
  }

  sit(seat: SeatReference, direction: Direction): void {
    this.seat = seat;
    this.direction = direction;
  }

  /** Stops at the next tile */
  halt(): void {
    this.#path = this.#path.slice(0, 1);
    this.#onArrival = null;
  }

  standUp(tile: Tile): void {
    this.seat = null;
    this.position = centreOf(tile);
  }

  face(tile: Tile): void {
    const step = { x: Math.sign(tile.x - this.tile.x), y: Math.sign(tile.y - this.tile.y) };

    if (step.x || step.y) {
      this.direction = directionOf(step);
    }
  }

  /** Returns whether it moved */
  tick(seconds: number): boolean {
    if (!this.isWalking) {
      return false;
    }

    const { position, path, heading } = walkAlong(this.position, this.#path, seconds * TILES_PER_SECOND);

    this.position = position;
    this.#path = path;

    if (heading) {
      this.direction = directionOf(heading);
    }

    if (!path.length) {
      this.#arrive();
    }

    return true;
  }

  #arrive(): void {
    const onArrival = this.#onArrival;

    this.#onArrival = null;
    onArrival?.();
  }
}
