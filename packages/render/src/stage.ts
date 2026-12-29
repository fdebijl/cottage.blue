// Lets Pixi run under a Content-Security-Policy without 'unsafe-eval'
import 'pixi.js/unsafe-eval';

import { unproject, type MothLook, type ScreenPoint } from '@cottage/art';
import { isInRoom, tileAt, type Catalogue, type Room, type Tile } from '@cottage/core';
import { autoDetectRenderer, Container, type Renderer } from 'pixi.js';

import { AssetLibrary, type AssetSource } from './asset-library.ts';
import { Baker } from './baker.ts';
import { Camera, toScreenPixels, type CameraMode, type Insets } from './camera.ts';
import { FrameStats, type FrameSummary } from './frame-stats.ts';
import { MothView, type MothState } from './moth-view.ts';
import { Pictures } from './pictures.ts';
import { findTopmost } from './placed-sprite.ts';
import { listenToPointer } from './pointer.ts';
import { drawReveal, HIDDEN_ENOUGH, hiddenShare } from './reveal.ts';
import { RoomView, type Selection } from './room-view.ts';
import { SheetTexture } from './textures.ts';

/** What is at a point on the screen */
export interface Hit {
  item: string | null;
  moth: string | null;
  /** The floor tile behind it, or null outside the room */
  tile: Tile | null;
  /** The native pixel */
  point: ScreenPoint;
}

export interface StageEvents {
  /** Runs before every frame, with the time since the last one */
  onFrame: (seconds: number) => void;
  onTap: (hit: Hit) => void;
  /** The mouse moved to another place, or left the room. Never happens on a touch screen. */
  onHover: (hit: Hit | null) => void;
  /** Gets what is at the start of the drag. Return true to follow it. Otherwise, it moves the camera. */
  onDragStart: (hit: Hit, isMouse: boolean) => boolean;
  /** Gets the native pixel under the pointer. Also happens when the view scrolls underneath it. */
  onDrag: (point: ScreenPoint) => void;
  /** `isDropped` is false if the browser interrupted the drag */
  onDragEnd: (isDropped: boolean) => void;
  /** Runs after every change on the screen, for whatever has to move along with it */
  onDraw: () => void;
}

const GRASS = '#b1b169';

/** A tab in the background gets no frames. Without a limit, everything would jump when it comes back. */
const LONGEST_FRAME = 0.1;

/** Dragging something this close to the edge scrolls the view, at this speed per second. Both in CSS pixels. */
const SCROLL_MARGIN = 44;
const SCROLL_SPEED = 280;

/** Draws a room with furniture and moths. It decides nothing about what they do. */
export class Stage {
  readonly events: Partial<StageEvents> = {};
  readonly catalogue: Catalogue;
  readonly pictures: Pictures;
  readonly #renderer: Renderer;
  readonly #container: HTMLElement;
  readonly #canvas: HTMLCanvasElement;
  readonly #baker = new Baker();
  readonly #camera = new Camera();
  readonly #stats = new FrameStats();
  readonly #root = new Container({ interactiveChildren: false });
  readonly #room: RoomView;

  readonly #moths = new Map<string, MothView>();
  /** What every moth should be doing, including those that are still being drawn or whose seat is not there yet */
  readonly #mothStates = new Map<string, MothState>();
  /** Counts what was asked of each moth, to recognise drawings that arrive too late */
  readonly #mothRequests = new Map<string, number>();
  #followed: string | null = null;
  #isDecorating = false;
  /** Where something is being dragged, in CSS pixels */
  #dragged: ScreenPoint | null = null;
  #insets: Insets = { right: 0, bottom: 0 };
  #isDirty = true;
  #lastFrame = 0;
  #pixelRatio = 1;

  static async create(container: HTMLElement, assets: AssetSource): Promise<Stage> {
    const renderer = await autoDetectRenderer({
      // Leaves out the fallback without a GPU, which draws translucent and changing textures wrongly
      preference: ['webgl', 'webgpu'],
      background: GRASS,
      antialias: false,
      width: 1,
      height: 1
    });

    return new Stage(renderer, container, assets);
  }

  private constructor(renderer: Renderer, container: HTMLElement, assets: AssetSource) {
    const library = new AssetLibrary(assets);

    this.catalogue = library.catalogue;
    this.pictures = new Pictures(library, this.#baker);
    this.#renderer = renderer;
    this.#container = container;
    this.#canvas = renderer.canvas as HTMLCanvasElement;
    this.#room = new RoomView(this.#baker, library, () => {
      this.#camera.setRoom(this.#room.bounds);
      // Seats may have moved, or disappeared
      this.#mothStates.forEach((state, id) => this.setMothState(id, state));
      this.#isDirty = true;
    });
    this.#root.addChild(this.#room.container);
    container.append(this.#canvas);

    this.#watchSize();
    // Phones may take the GPU away while another app is open. Pixi uploads everything again, but does not draw it.
    this.#canvas.addEventListener('webglcontextrestored', () => {
      this.#isDirty = true;
    });
    listenToPointer(this.#canvas, {
      onTap: (point) => this.events.onTap?.(this.#hit(point)),
      onHover: (point) => this.events.onHover?.(point && this.#hit(point)),
      onDragStart: (start, isMouse) => {
        this.#dragged = this.events.onDragStart?.(this.#hit(start), isMouse) ? start : null;
      },
      onDrag: (point, dx, dy) => {
        if (this.#dragged) {
          this.#dragged = point;
          this.events.onDrag?.(this.#toNative(point));
        } else {
          this.#pan(dx, dy);
        }
      },
      onDragEnd: (isDropped) => {
        if (this.#dragged) {
          this.#dragged = null;
          this.events.onDragEnd?.(isDropped);
        }
      }
    });
    requestAnimationFrame((now) => {
      this.#lastFrame = now;
      this.#nextFrame(now);
    });
  }

  /** Shows a room, or another version of it. Moths stay where they are. */
  async setRoom(room: Room): Promise<void> {
    await this.#room.setRoom(room);
    this.#isDirty = true;
  }

  /** Adds a moth, or changes how it looks */
  async setMoth(id: string, look: MothLook, state: MothState): Promise<void> {
    const request = (this.#mothRequests.get(id) ?? 0) + 1;

    this.#mothRequests.set(id, request);
    this.setMothState(id, state);

    const sheet = await this.#baker.moth(look);

    // It may have changed again, or left, while this was being drawn
    if (request !== this.#mothRequests.get(id)) {
      return;
    }

    const texture = new SheetTexture(sheet);
    const known = this.#moths.get(id);

    if (known) {
      known.setTexture(texture);
    } else {
      // It may have moved in the meantime
      const moth = new MothView(id, texture, this.#room.resolveSeat(this.#mothStates.get(id)!));

      moth.isFaded = this.#isDecorating;
      this.#moths.set(id, moth);
      this.#room.shadows.addChild(moth.shadow);
      this.#room.overlays.addChild(moth.silhouette.sprite);
    }

    this.#isDirty = true;
  }

  removeMoth(id: string): void {
    this.#mothRequests.set(id, (this.#mothRequests.get(id) ?? 0) + 1);
    this.#moths.get(id)?.destroy();
    this.#moths.delete(id);
    this.#mothStates.delete(id);
    this.#isDirty = true;
  }

  setMothState(id: string, state: MothState): void {
    this.#mothStates.set(id, state);
    this.#moths.get(id)?.setState(this.#room.resolveSeat(state));
    this.#isDirty = true;
  }

  interact(id: string): void {
    this.#moths.get(id)?.interact();
  }

  /** The moth that belongs to the player: the camera follows it, and it never gets lost behind furniture */
  follow(id: string | null): void {
    this.#followed = id;
    this.#isDirty = true;
  }

  setCameraMode(mode: CameraMode): void {
    this.#camera.setMode(mode);
    this.#isDirty = true;
  }

  /** Fades the moths, so that they are not in the way, and keeps the camera where it is */
  setDecorating(isDecorating: boolean): void {
    this.#isDecorating = isDecorating;
    this.#moths.forEach((moth) => {
      moth.isFaded = isDecorating;
    });
    this.#isDirty = true;
  }

  /** Keeps the room visible next to a panel. Takes CSS pixels. */
  setInsets(insets: Insets): void {
    this.#insets = insets;
    this.#fitCamera();
  }

  /** Marks a tile and an item, for example the ones under the mouse */
  highlight(tile: Tile | null, item: string | null): void {
    this.#room.highlight(tile, item);
    this.#canvas.style.cursor = item ? 'pointer' : '';
    this.#isDirty = true;
  }

  /** Marks the item that the player is working on */
  select(selection: Selection | null): void {
    this.#room.select(selection);
    this.#isDirty = true;
  }

  /** Scrolls to a native pixel, if the room does not fit on the screen */
  lookAt(point: ScreenPoint): void {
    this.#camera.lookAt(point);
    this.#isDirty = true;
  }

  /** Where the top of the head of a moth is on the screen, in CSS pixels, or null if it is not there yet */
  headOf(id: string): ScreenPoint | null {
    const top = this.#moths.get(id)?.top;
    const { offset, scale } = this.#camera;

    return top
      ? { x: (top.x * scale + offset.x) / this.#pixelRatio, y: (top.y * scale + offset.y) / this.#pixelRatio }
      : null;
  }

  /** The position on the floor in the middle of the view, which may be outside the room */
  get centre(): { x: number; y: number } {
    const { width, height } = this.#container.getBoundingClientRect();

    return unproject(this.#toNative({ x: (width - this.#insets.right) / 2, y: (height - this.#insets.bottom) / 2 }));
  }

  get stats(): FrameSummary & { scale: number; pixelRatio: number } {
    return { ...this.#stats.summarize(), scale: this.#camera.scale, pixelRatio: this.#pixelRatio };
  }

  get #player(): MothView | undefined {
    return this.#followed === null ? undefined : this.#moths.get(this.#followed);
  }

  #watchSize(): void {
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry!.contentRect;

      this.#resize(width, height, entry!.devicePixelContentBoxSize?.[0]);
    });

    try {
      observer.observe(this.#container, { box: 'device-pixel-content-box' });
    } catch {
      // Not supported by Safari, where screens have a whole-number ratio and rounding is just as good
      observer.observe(this.#container);
    }
  }

  /** Takes a size in CSS pixels, and the exact size in screen pixels if the browser knows it */
  #resize(cssWidth: number, cssHeight: number, exact?: ResizeObserverSize): void {
    const pixelRatio = window.devicePixelRatio;
    const width = Math.max(1, toScreenPixels(cssWidth, pixelRatio, exact?.inlineSize));
    const height = Math.max(1, toScreenPixels(cssHeight, pixelRatio, exact?.blockSize));

    this.#pixelRatio = pixelRatio;
    // Every screen pixel gets one canvas pixel. Letting the browser stretch the canvas would blur the art.
    this.#renderer.resize(width, height, 1);
    this.#canvas.style.width = `${width / pixelRatio}px`;
    this.#canvas.style.height = `${height / pixelRatio}px`;
    this.#fitCamera();
    // Resizing clears the canvas, so waiting for the next frame would make it flicker
    this.#draw();
  }

  #fitCamera(): void {
    const { width, height } = this.#renderer;

    this.#camera.resize({ width, height }, this.#pixelRatio, {
      right: this.#insets.right * this.#pixelRatio,
      bottom: this.#insets.bottom * this.#pixelRatio
    });
    this.#isDirty = true;
  }

  #toNative({ x, y }: ScreenPoint): ScreenPoint {
    return this.#camera.toNative({ x: x * this.#pixelRatio, y: y * this.#pixelRatio });
  }

  #hit(point: ScreenPoint): Hit {
    const native = this.#toNative(point);
    const tile = tileAt(unproject(native));
    const { drawn, size } = this.#room;
    const found = findTopmost(this.#isDecorating ? drawn.filter(({ moth }) => !moth) : drawn, native);

    return {
      item: found?.item?.item.id ?? null,
      moth: found?.moth?.id ?? null,
      tile: isInRoom(size, tile) ? tile : null,
      point: native
    };
  }

  #pan(dx: number, dy: number): void {
    this.#camera.pan(dx * this.#pixelRatio, dy * this.#pixelRatio);
    this.#isDirty = true;
  }

  /** Scrolls the view while something is held near its edge */
  #scrollAtEdge(point: ScreenPoint, seconds: number): void {
    const { width, height } = this.#container.getBoundingClientRect();

    const push = (position: number, length: number): number =>
      (position < SCROLL_MARGIN ? 1 : position > length - SCROLL_MARGIN ? -1 : 0) * SCROLL_SPEED * seconds;

    const dx = push(point.x, width - this.#insets.right);
    const dy = push(point.y, height - this.#insets.bottom);

    if (dx || dy) {
      this.#pan(dx, dy);
      this.events.onDrag?.(this.#toNative(point));
    }
  }

  #nextFrame(now: number): void {
    requestAnimationFrame((next) => this.#nextFrame(next));

    const started = performance.now();
    const interval = now - this.#lastFrame;
    const seconds = Math.min(interval / 1000, LONGEST_FRAME);

    this.#lastFrame = now;

    // Moving to another screen does not always change the size in CSS pixels, so not every browser reports it
    if (window.devicePixelRatio !== this.#pixelRatio) {
      const { width, height } = this.#container.getBoundingClientRect();

      this.#resize(width, height);
    }

    this.events.onFrame?.(seconds);

    if (this.#dragged) {
      this.#scrollAtEdge(this.#dragged, seconds);
    }

    for (const moth of this.#moths.values()) {
      this.#isDirty = moth.tick(seconds) || this.#isDirty;
    }

    const followed = this.#isDecorating ? null : this.#player;

    // The middle of the moth, rather than its feet
    this.#isDirty = this.#camera.update(followed ? { x: followed.anchor.x, y: followed.anchor.y - 35 } : null, seconds)
      || this.#isDirty;

    // Nothing moves most of the time, and not drawing saves battery
    if (this.#isDirty) {
      this.#draw();
    }

    this.#stats.add(interval, performance.now() - started);
  }

  #draw(): void {
    this.#isDirty = false;
    this.#room.arrange(this.#moths.values());
    this.#showHidden();
    this.#root.scale.set(this.#camera.scale);
    this.#root.position.set(this.#camera.offset.x, this.#camera.offset.y);
    this.#renderer.render(this.#root);
    this.events.onDraw?.();
  }

  /** Shows the player's moth through what hides it */
  #showHidden(): void {
    const moth = this.#player;
    const position = this.#room.drawn.findIndex((drawn) => drawn.moth === moth);

    this.#moths.forEach(({ silhouette }) => silhouette.hide());

    if (!moth || position < 0 || this.#isDecorating) {
      return;
    }

    const { placed, silhouette, texture: { palette } } = moth;
    const inFront = this.#room.drawn.slice(position + 1);
    const furniture = inFront.flatMap(({ item, sprites }) => (item ? sprites : []));
    const moths = inFront.flatMap((drawn) => (drawn.moth ? drawn.sprites : []));

    if (hiddenShare(placed, furniture) >= HIDDEN_ENOUGH) {
      drawReveal({ ...placed, palette }, furniture, silhouette.pixels, moths);
      silhouette.show(placed);
    }
  }
}
