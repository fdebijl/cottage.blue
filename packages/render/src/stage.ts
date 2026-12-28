// Lets Pixi run under a Content-Security-Policy without 'unsafe-eval'
import 'pixi.js/unsafe-eval';

import {
  drawTileMarker,
  paintOrder,
  project,
  unproject,
  type MothLook,
  type RoomShell,
  type ScreenPoint
} from '@cottage/art';
import { isInRoom, tileAt, type RoomSize, type Tile } from '@cottage/core';
import { autoDetectRenderer, Container, Sprite, Texture, type Renderer } from 'pixi.js';

import type { FlatImage } from './bake.worker.ts';
import { Baker } from './baker.ts';
import { Camera, toScreenPixels, type CameraMode } from './camera.ts';
import { FrameStats, type FrameSummary } from './frame-stats.ts';
import { FurnitureLibrary, type FurnitureSource } from './furniture-library.ts';
import { ItemView } from './item-view.ts';
import { MothView, type MothState, type PlacedMothState } from './moth-view.ts';
import { findTopmost, type PlacedSprite } from './placed-sprite.ts';
import { listenToPointer } from './pointer.ts';
import { drawReveal, HIDDEN_ENOUGH, hiddenShare, type HiddenSprite, type RevealMode } from './reveal.ts';
import { seatsOf, type SceneItem } from './scene-item.ts';
import { createSource, SheetTexture, toBytes } from './textures.ts';

export interface Scene {
  shell: RoomShell;
  items: readonly SceneItem[];
}

/** What is at a point on the screen */
export interface Hit {
  item: string | null;
  moth: string | null;
  /** The floor tile behind it, or null outside the room */
  tile: Tile | null;
  /** The native pixel */
  point: ScreenPoint;
}

export interface RevealSettings {
  /** For the player's own moth, when furniture hides it */
  moth: RevealMode;
  /** For furniture that the player's moth hides. This draws over the moth, so it is only meant for decorating. */
  furniture: RevealMode;
}

export interface StageEvents {
  /** Runs before every frame, with the time since the last one */
  onFrame: (seconds: number) => void;
  onTap: (hit: Hit) => void;
  /** The mouse moved to another place, or left the room. Never happens on a touch screen. */
  onHover: (hit: Hit | null) => void;
}

/** Something visible in the room, listed from back to front */
interface Drawn {
  sprites: PlacedSprite[];
  item: ItemView | null;
  moth: MothView | null;
}

const GRASS = '#b1b169';

/** A tab in the background gets no frames. Without a limit, everything would jump when it comes back. */
const LONGEST_FRAME = 0.1;

const toSprite = ({ width, height, origin, data }: FlatImage): Sprite => {
  const sprite = new Sprite(new Texture({ source: createSource(width, height, toBytes(data)) }));

  sprite.position.set(-origin.x, -origin.y);

  return sprite;
};

/** Draws a room with furniture and moths. It decides nothing about what they do. */
export class Stage {
  readonly events: Partial<StageEvents> = {};
  readonly #renderer: Renderer;
  readonly #container: HTMLElement;
  readonly #canvas: HTMLCanvasElement;
  readonly #baker = new Baker();
  readonly #library: FurnitureLibrary;
  readonly #camera = new Camera();
  readonly #stats = new FrameStats();

  readonly #root = new Container({ interactiveChildren: false });
  readonly #floor = new Container();
  readonly #shadows = new Container();
  readonly #marker = toSprite(drawTileMarker());
  readonly #things = new Container({ sortableChildren: true });
  readonly #overlays = new Container();

  readonly #items = new Map<string, ItemView>();
  readonly #moths = new Map<string, MothView>();
  /** What every moth should be doing, including those that are still being drawn or whose seat is not there yet */
  readonly #mothStates = new Map<string, MothState>();
  #size: RoomSize = { width: 0, depth: 0 };
  #drawn: Drawn[] = [];
  #followed: string | null = null;
  #reveal: RevealSettings = { moth: 'fade', furniture: 'off' };
  #sceneRequest = 0;
  /** Counts what was asked of each moth, to recognise drawings that arrive too late */
  readonly #mothRequests = new Map<string, number>();
  #isDirty = true;
  #lastFrame = 0;
  #pixelRatio = 1;

  static async create(container: HTMLElement, furniture: FurnitureSource): Promise<Stage> {
    const renderer = await autoDetectRenderer({
      // Leaves out the fallback without a GPU, which draws translucent and changing textures wrongly
      preference: ['webgl', 'webgpu'],
      background: GRASS,
      antialias: false,
      width: 1,
      height: 1
    });

    return new Stage(renderer, container, furniture);
  }

  private constructor(renderer: Renderer, container: HTMLElement, furniture: FurnitureSource) {
    this.#renderer = renderer;
    this.#container = container;
    this.#canvas = renderer.canvas as HTMLCanvasElement;
    this.#library = new FurnitureLibrary(furniture);
    this.#marker.visible = false;
    this.#root.addChild(this.#floor, this.#shadows, this.#marker, this.#things, this.#overlays);
    container.append(this.#canvas);

    this.#watchSize();
    // Phones may take the GPU away while another app is open. Pixi uploads everything again, but does not draw it.
    this.#canvas.addEventListener('webglcontextrestored', () => {
      this.#isDirty = true;
    });
    listenToPointer(this.#canvas, {
      onTap: (point) => this.events.onTap?.(this.#hit(point)),
      onHover: (point) => this.events.onHover?.(point && this.#hit(point)),
      onDrag: (dx, dy) => {
        this.#camera.pan(dx * this.#pixelRatio, dy * this.#pixelRatio);
        this.#isDirty = true;
      }
    });
    requestAnimationFrame((now) => {
      this.#lastFrame = now;
      this.#nextFrame(now);
    });
  }

  /** Replaces the room and its furniture. Moths stay where they are. */
  async setScene({ shell, items }: Scene): Promise<void> {
    const request = ++this.#sceneRequest;

    const [image, views] = await Promise.all([
      this.#baker.shell(shell),
      Promise.all(items.map((item) => this.#loadItem(item)))
    ]);

    // A newer scene may have been requested in the meantime
    if (request !== this.#sceneRequest) {
      views.forEach((view) => view?.destroy());

      return;
    }

    this.#floor.removeChildren().forEach((child) => child.destroy({ texture: true, textureSource: true }));
    this.#floor.addChild(toSprite(image));
    this.#items.forEach((view) => view.destroy());
    this.#items.clear();

    for (const view of views) {
      if (view) {
        this.#items.set(view.item.id, view);
      }
    }

    this.#size = shell.size;
    this.#camera.setRoom({ x: -image.origin.x, y: -image.origin.y, width: image.width, height: image.height });
    this.#mothStates.forEach((state, id) => this.setMothState(id, state));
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
      const moth = new MothView(id, texture, this.#resolveSeat(this.#mothStates.get(id)!));

      this.#moths.set(id, moth);
      this.#shadows.addChild(moth.shadow);
      this.#overlays.addChild(moth.silhouette.sprite);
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
    this.#moths.get(id)?.setState(this.#resolveSeat(state));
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

  setReveal(settings: RevealSettings): void {
    this.#reveal = settings;
    this.#isDirty = true;
  }

  /** Marks a tile and an item, for example the ones under the mouse */
  highlight(tile: Tile | null, item: string | null): void {
    this.#marker.visible = tile !== null;

    if (tile) {
      const { x, y } = project(tile.x, tile.y);

      this.#marker.position.set(x - this.#marker.texture.width / 2, y);
    }

    this.#items.forEach((view) => {
      view.isHighlighted = view.item.id === item;
    });
    this.#isDirty = true;
  }

  get stats(): FrameSummary & { scale: number; pixelRatio: number } {
    return { ...this.#stats.summarize(), scale: this.#camera.scale, pixelRatio: this.#pixelRatio };
  }

  /** Finds out where a seat is. A moth whose seat does not exist stands on the floor. */
  #resolveSeat(state: MothState): PlacedMothState {
    const host = state.seat && this.#items.get(state.seat.item);
    const seat = host && seatsOf(host.item, host.asset)[state.seat!.index];

    return seat
      ? { ...state, position: seat.position, height: seat.height }
      : { ...state, seat: null, height: 0 };
  }

  get #player(): MothView | undefined {
    return this.#followed === null ? undefined : this.#moths.get(this.#followed);
  }

  async #loadItem(item: SceneItem): Promise<ItemView | null> {
    const asset = this.#library.find(item.type);

    // One missing piece should not keep anyone out of the room
    if (!asset) {
      console.warn(`Skipped unknown furniture: ${item.type}`);

      return null;
    }

    return new ItemView(item, asset, await this.#library.load(item.type, asset, item.variant));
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
    this.#camera.resize({ width, height }, pixelRatio);
    // Resizing clears the canvas, so waiting for the next frame would make it flicker
    this.#draw();
  }

  #hit(point: ScreenPoint): Hit {
    const native = this.#camera.toNative({ x: point.x * this.#pixelRatio, y: point.y * this.#pixelRatio });
    const tile = tileAt(unproject(native));
    const found = findTopmost(this.#drawn, native);

    return {
      item: found?.item?.item.id ?? null,
      moth: found?.moth?.id ?? null,
      tile: isInRoom(this.#size, tile) ? tile : null,
      point: native
    };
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

    for (const moth of this.#moths.values()) {
      this.#isDirty = moth.tick(seconds) || this.#isDirty;
    }

    const followed = this.#player;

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
    this.#sort();
    this.#showHidden();
    this.#root.scale.set(this.#camera.scale);
    this.#root.position.set(this.#camera.offset.x, this.#camera.offset.y);
    this.#renderer.render(this.#root);
  }

  /** Puts everything in the right order, and lists what is visible from back to front */
  #sort(): void {
    this.#drawn = [];

    const onFloor: (ItemView | MothView)[] = [];
    const hosted = new Map<ItemView, (ItemView | MothView)[]>();

    for (const thing of [...this.#items.values(), ...this.#moths.values()]) {
      const hostId = thing instanceof ItemView ? thing.item.on : thing.state.seat?.item;
      const host = hostId === undefined ? undefined : this.#items.get(hostId);

      if (host && host !== thing) {
        hosted.set(host, [...(hosted.get(host) ?? []), thing]);
      } else {
        onFloor.push(thing);
      }
    }

    const arrange = (things: readonly (ItemView | MothView)[], layer: Container, height: number): void => {
      paintOrder(things, ({ box }) => box).forEach((thing, index) => {
        if (thing.container.parent !== layer) {
          layer.addChild(thing.container);
        }

        thing.container.zIndex = index;

        if (thing instanceof MothView) {
          this.#drawn.push({ sprites: [thing.placed], item: null, moth: thing });

          return;
        }

        const guests = hosted.get(thing) ?? [];

        this.#placeItem(thing, height);
        thing.setOccupied(guests.flatMap((guest) => (guest instanceof MothView ? guest.state.seat?.index ?? [] : [])));
        this.#drawn.push({ sprites: [thing.view], item: thing, moth: null });
        arrange(guests, thing.hosted, height + (thing.asset.surface ?? 0));

        if (thing.isOccupied && thing.front) {
          this.#drawn.push({ sprites: [thing.front], item: thing, moth: null });
        }
      });
    };

    arrange(onFloor, this.#things, 0);
  }

  #placeItem(view: ItemView, height: number): void {
    // Shadows on the floor are below everything, but the shadow of a lamp falls on the table it stands on
    const layer = height ? view.container : this.#shadows;

    if (view.shadow.parent !== layer) {
      layer.addChildAt(view.shadow, 0);
      view.place(height);
    }
  }

  /** Shows the player's moth through what hides it, and what it hides itself */
  #showHidden(): void {
    const moth = this.#player;

    for (const { reveal, silhouette } of this.#moths.values()) {
      reveal.hide();
      silhouette.hide();
    }

    const position = this.#drawn.findIndex((drawn) => drawn.moth === moth);

    if (!moth || position < 0) {
      return;
    }

    const { placed, texture: { palette } } = moth;

    if (this.#reveal.moth !== 'off') {
      const inFront = this.#drawn.slice(position + 1);
      const furniture = inFront.flatMap(({ item, sprites }) => (item ? sprites : []));
      const moths = inFront.flatMap((drawn) => (drawn.moth ? drawn.sprites : []));

      if (hiddenShare(placed, furniture) >= HIDDEN_ENOUGH) {
        drawReveal(placed, furniture, [{ ...placed, palette }], this.#reveal.moth, moth.silhouette.pixels, moths);
        moth.silhouette.show(placed);
      }
    }

    if (this.#reveal.furniture !== 'off') {
      const behind = this.#drawn.slice(0, position).toReversed().flatMap(({ item }): HiddenSprite[] =>
        (item && item.item.id !== moth.state.seat?.item && hiddenShare(item.view, [placed]) >= HIDDEN_ENOUGH
          ? [{ ...item.view, palette: item.texture.palette }]
          : []));

      if (behind.length) {
        drawReveal(placed, [placed], behind, this.#reveal.furniture, moth.reveal.pixels);
        moth.reveal.show(placed);
      }
    }
  }
}
