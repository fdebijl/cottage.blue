import {
  MOTH_ANCHOR,
  mothFrame,
  MOTH_SHADOW_FRAME,
  project,
  type Box,
  type Direction,
  type MothAnimation,
  type ScreenPoint
} from '@cottage/art';
import type { Position } from '@cottage/core';
import { Container, Sprite, Texture } from 'pixi.js';

import { placeSprite, type PlacedSprite } from './placed-sprite.ts';
import { createSource, toBytes, type SheetTexture } from './textures.ts';

export interface SeatReference {
  item: string;
  /** Index in the seats of that item */
  index: number;
}

/** What a moth is doing, as decided by the room it is in */
export interface MothState {
  position: Position;
  direction: Direction;
  isWalking: boolean;
  /** Where it sits, or null if it stands on the floor */
  seat: SeatReference | null;
  /** Whether its player has lost the connection */
  isAway: boolean;
}

/** The same, with the position of its seat filled in */
export interface PlacedMothState extends MothState {
  /** Height of the seat in native pixels, or 0 on the floor */
  height: number;
}

const WALK_FRAMES_PER_TILE = 5;
const BLINK_SECONDS = 0.13;
const HOP_SECONDS = 0.2;
const HOP_HEIGHT = 9;
/** In a room that is being decorated */
const FADED = 0.35;
const AWAY = 0.6;
const INTERACTION = { frames: [0, 1, 2, 2, 1, 0], secondsPerFrame: 0.09 };

/** The largest a moth can be */
const OVERLAY = { width: MOTH_ANCHOR.x * 2 + 2, height: MOTH_ANCHOR.y + 12 };

/** Extra pixels to draw over a moth. Uploaded again on every change, so it is only as large as a moth. */
export class Overlay {
  readonly sprite: Sprite;
  readonly pixels = { width: OVERLAY.width, data: new Uint32Array(OVERLAY.width * OVERLAY.height) };
  readonly #bytes = new Uint8Array(OVERLAY.width * OVERLAY.height * 4);
  readonly #source = createSource(OVERLAY.width, OVERLAY.height, this.#bytes);

  constructor() {
    this.sprite = new Sprite({ texture: new Texture({ source: this.#source }), visible: false });
  }

  show({ x, y }: ScreenPoint): void {
    toBytes(this.pixels.data, this.#bytes);
    this.#source.update();
    this.sprite.position.set(x, y);
    this.sprite.visible = true;
  }

  hide(): void {
    this.sprite.visible = false;
  }

  destroy(): void {
    this.sprite.destroy({ texture: true, textureSource: true });
  }
}

export class MothView {
  readonly id: string;
  readonly container = new Container();
  readonly shadow: Sprite;
  /** Shows this moth when something else hides it */
  readonly silhouette = new Overlay();
  texture: SheetTexture;
  state: PlacedMothState;
  placed!: PlacedSprite;
  /** Where its feet are in native pixels, before rounding */
  anchor: ScreenPoint = { x: 0, y: 0 };
  readonly #sprite: Sprite;
  #distance = 0;
  #clock: number;
  #frame = '';
  #hop: { from: ScreenPoint; seconds: number } | null = null;
  #interaction: number | null = null;
  #isFaded = false;

  constructor(id: string, texture: SheetTexture, state: PlacedMothState) {
    this.id = id;
    this.texture = texture;
    this.state = state;
    // Moths that arrive together should not blink together
    this.#clock = [...id].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % 4;
    this.shadow = new Sprite(texture.frame(MOTH_SHADOW_FRAME));
    this.#sprite = new Sprite();
    this.container.addChild(this.#sprite);
    this.#update();
  }

  /** Moths are points on the floor, so that they can walk through each other */
  get box(): Box {
    const { position: { x, y } } = this.state;

    return { x0: x, x1: x, y0: y, y1: y, z0: 0, z1: 1 };
  }

  setState(state: PlacedMothState): void {
    const { state: previous } = this;

    if (state.seat?.item !== previous.seat?.item || state.seat?.index !== previous.seat?.index) {
      this.#hop = { from: this.anchor, seconds: 0 };
      this.#interaction = null;
    } else {
      this.#distance += Math.hypot(state.position.x - previous.position.x, state.position.y - previous.position.y);
    }

    this.state = state;
    this.#update();
  }

  setTexture(texture: SheetTexture): void {
    const previous = this.texture;

    this.texture = texture;
    this.#frame = '';
    this.shadow.texture = texture.frame(MOTH_SHADOW_FRAME);
    this.#update();
    previous.destroy();
  }

  /** Lets everything behind it shine through */
  set isFaded(value: boolean) {
    this.#isFaded = value;
    this.#update();
  }

  /** The middle of the top of its head, in native pixels */
  get top(): ScreenPoint {
    return { x: this.anchor.x, y: this.placed.y };
  }

  /** Reaches out once. Ignored while it sits or walks. */
  interact(): void {
    if (!this.state.seat && !this.state.isWalking) {
      this.#interaction = 0;
    }
  }

  /** Advances the animation. Returns whether anything looks different. */
  tick(seconds: number): boolean {
    this.#clock += seconds;

    if (this.#interaction !== null) {
      this.#interaction += seconds;

      if (this.state.isWalking || this.#interaction >= INTERACTION.frames.length * INTERACTION.secondsPerFrame) {
        this.#interaction = null;
      }
    }

    if (this.#hop) {
      this.#hop.seconds += seconds;

      if (this.#hop.seconds >= HOP_SECONDS) {
        this.#hop = null;
      }

      this.#update();

      return true;
    }

    const frame = this.#frame;

    this.#update();

    return frame !== this.#frame;
  }

  destroy(): void {
    this.silhouette.destroy();
    this.shadow.destroy();
    this.container.destroy({ children: true });
    this.texture.destroy();
  }

  #currentFrame(): [animation: MothAnimation, index: number] {
    if (this.#hop) {
      return ['walk', 1];
    }

    if (this.state.seat) {
      return ['sit', 0];
    }

    if (this.state.isWalking) {
      return ['walk', Math.floor(this.#distance * WALK_FRAMES_PER_TILE) % 4];
    }

    if (this.#interaction !== null) {
      return ['interact', INTERACTION.frames[Math.floor(this.#interaction / INTERACTION.secondsPerFrame)] ?? 0];
    }

    // The pauses between blinks vary, or a room full of moths would look mechanical
    const pause = 2.5 + 2 * Math.abs(Math.sin(Math.floor(this.#clock / 5)));

    return ['idle', this.#clock % 5 > pause && this.#clock % 5 < pause + BLINK_SECONDS ? 1 : 0];
  }

  #update(): void {
    const { state: { position, direction, seat, height, isAway }, texture } = this;
    const [animation, index] = this.#currentFrame();
    const frame = mothFrame(animation, index, direction);
    const target = project(position.x, position.y, height);

    this.anchor = target;

    if (this.#hop) {
      const { from, seconds } = this.#hop;
      const progress = Math.min(1, seconds / HOP_SECONDS);

      this.anchor = {
        x: from.x + (target.x - from.x) * progress,
        y: from.y + (target.y - from.y) * progress - Math.sin(progress * Math.PI) * HOP_HEIGHT
      };
    }

    if (frame !== this.#frame) {
      this.#frame = frame;
      this.#sprite.texture = texture.frame(frame);
    }

    this.placed = placeSprite(texture.sheet, frame, this.anchor);
    this.#sprite.position.set(this.placed.x, this.placed.y);

    const shadow = placeSprite(texture.sheet, MOTH_SHADOW_FRAME, project(position.x, position.y));

    this.shadow.position.set(shadow.x, shadow.y);
    this.shadow.visible = !seat;
    this.container.alpha = this.shadow.alpha = this.#isFaded ? FADED : isAway ? AWAY : 1;
  }
}
