import type { ScreenPoint } from '@cottage/art';

export interface Size {
  width: number;
  height: number;
}

export interface Rect extends Size {
  x: number;
  y: number;
}

/** Parts of the screen that something else covers, such as a panel */
export interface Insets {
  right: number;
  bottom: number;
}

/** `auto` shows the whole room, unless that makes it too small to use on this screen */
export type CameraMode = 'auto' | 'room' | 'follow';

export interface CameraView {
  /** Screen pixels per native pixel. Always a whole number, so that every pixel of the art stays the same size. */
  scale: number;
  isFollowing: boolean;
}

/** Below this many CSS pixels per native pixel, a moth is hard to see and a tile is hard to tap */
const SMALLEST_READABLE = 1;
/** How large a native pixel is when following, in CSS pixels */
const COMFORTABLE = 1.25;
/** Garden to keep in view beyond the room while following, in native pixels */
const EDGE = 12;
/** How quickly the camera catches up. Higher is faster. */
const FOLLOW_SPEED = 5;

/** The largest whole-number scale at which the content fits, but at least 1 */
export const fitScale = (viewport: Size, content: Size): number =>
  Math.max(1, Math.floor(Math.min(viewport.width / content.width, viewport.height / content.height)));

/**
 * Converts a CSS length to whole screen pixels. The browser knows the exact number if the ratio is not whole, but
 * Chrome leaves the ratio out of it while emulating a phone, so it is only used if it is plausible.
 */
export const toScreenPixels = (length: number, pixelRatio: number, exact?: number): number =>
  (exact !== undefined && Math.abs(exact - length * pixelRatio) < 2 ? exact : Math.round(length * pixelRatio));

/** Picks a scale for a viewport in screen pixels, on a screen with `pixelRatio` screen pixels per CSS pixel */
export const chooseView = (viewport: Size, room: Size, pixelRatio: number, mode: CameraMode): CameraView => {
  const fitted = fitScale(viewport, room);
  const isTooSmall = fitted / pixelRatio < SMALLEST_READABLE;

  if (mode === 'room' || (mode === 'auto' && !isTooSmall)) {
    // Nothing is smaller than one screen pixel, so a narrow window may still cut off a part of the room
    return { scale: fitted, isFollowing: room.width * fitted > viewport.width || room.height * fitted > viewport.height };
  }

  return { scale: Math.max(fitted + 1, Math.ceil(COMFORTABLE * pixelRatio)), isFollowing: true };
};

/** Where the start of the content ends up on one axis when `centre` is in the middle, without showing too much garden */
const placeAxis = (viewport: number, start: number, length: number, scale: number, centre: number): number => {
  const room = (length + EDGE * 2) * scale;

  if (room <= viewport) {
    return (viewport - length * scale) / 2 - start * scale;
  }

  const first = -(start - EDGE) * scale;
  const last = viewport - (start + length + EDGE) * scale;

  return Math.max(last, Math.min(first, viewport / 2 - centre * scale));
};

/** Decides which part of the room is on the screen. Knows nothing about what is drawn. */
export class Camera {
  mode: CameraMode = 'auto';
  scale = 1;
  isFollowing = false;
  /** Screen position of the native point (0, 0), in whole screen pixels */
  offset: ScreenPoint = { x: 0, y: 0 };

  #viewport: Size = { width: 1, height: 1 };
  #pixelRatio = 1;
  #room: Rect = { x: 0, y: 0, width: 1, height: 1 };
  /** Where the view trails behind the target, in native pixels */
  #lag: ScreenPoint = { x: 0, y: 0 };
  #target: ScreenPoint | null = null;
  /** Set while the player looks around by dragging, or while there is nothing to follow any more */
  #lookingAt: ScreenPoint | null = null;

  /** Takes sizes in screen pixels, and keeps the room out of the insets */
  resize({ width, height }: Size, pixelRatio: number, { right, bottom }: Insets = { right: 0, bottom: 0 }): void {
    this.#viewport = { width: Math.max(1, width - right), height: Math.max(1, height - bottom) };
    this.#pixelRatio = pixelRatio;
    this.#apply();
  }

  setRoom(room: Rect): void {
    this.#room = room;
    this.#apply();
  }

  setMode(mode: CameraMode): void {
    if (mode === this.mode) {
      return;
    }

    this.mode = mode;
    this.#lookingAt = null;
    this.#lag = { x: 0, y: 0 };
    this.#apply();
  }

  /**
   * Follows a point in native pixels, which should not be rounded. Without one, the view stays where it is, and glides
   * back once there is a point to follow again. Returns whether the view changed.
   */
  update(target: ScreenPoint | null, seconds: number): boolean {
    const previous = this.#target;
    const hasMoved = target?.x !== previous?.x || target?.y !== previous?.y;

    if (!target && previous) {
      this.#lookingAt ??= this.#middle();
    }

    if (hasMoved && target && (previous || this.#lookingAt)) {
      const from = this.#lookingAt ?? { x: previous!.x + this.#lag.x, y: previous!.y + this.#lag.y };

      this.#lag = { x: from.x - target.x, y: from.y - target.y };
      this.#lookingAt = null;
    }

    this.#target = target;

    if (!this.#lookingAt) {
      const keep = Math.exp(-FOLLOW_SPEED * seconds);

      this.#lag = { x: this.#lag.x * keep, y: this.#lag.y * keep };
    }

    const { x, y } = this.offset;

    this.#apply();

    return x !== this.offset.x || y !== this.offset.y;
  }

  /** Drags the view by a distance in screen pixels, until the target moves again */
  pan(dx: number, dy: number): void {
    if (!this.isFollowing) {
      return;
    }

    const middle = this.#middle();

    this.#lookingAt = { x: middle.x - dx / this.scale, y: middle.y - dy / this.scale };
    this.#apply();
  }

  /** The native pixel in the middle of the view */
  #middle(): ScreenPoint {
    return this.toNative({ x: this.#viewport.width / 2, y: this.#viewport.height / 2 });
  }

  /** Moves to a native pixel if only a part of the room is visible, until the target moves again */
  lookAt(point: ScreenPoint): void {
    if (this.isFollowing) {
      this.#lookingAt = point;
      this.#apply();
    }
  }

  toNative({ x, y }: ScreenPoint): ScreenPoint {
    return { x: (x - this.offset.x) / this.scale, y: (y - this.offset.y) / this.scale };
  }

  #apply(): void {
    const { scale, isFollowing } = chooseView(this.#viewport, this.#room, this.#pixelRatio, this.mode);
    const { x, y, width, height } = this.#room;
    const target = this.#target ?? { x: x + width / 2, y: y + height / 2 };

    // A sprite moves by whole native pixels. Rounding the target in the same way, separately from the lag, moves the
    // camera at the same moments. Otherwise a walking moth would shiver.
    const centre = this.#lookingAt ?? {
      x: Math.round(target.x) + Math.round(this.#lag.x * scale) / scale,
      y: Math.round(target.y) + Math.round(this.#lag.y * scale) / scale
    };

    this.scale = scale;
    this.isFollowing = isFollowing;
    this.offset = {
      x: Math.round(placeAxis(this.#viewport.width, x, width, scale, isFollowing ? centre.x : x + width / 2)),
      y: Math.round(placeAxis(this.#viewport.height, y, height, scale, isFollowing ? centre.y : y + height / 2))
    };
  }
}
