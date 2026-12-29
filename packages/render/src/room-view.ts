import {
  directionOf,
  drawTileMarker,
  hex,
  paintOrder,
  project,
  type FixtureAsset,
  type FurnitureAsset,
  type RoomShell
} from '@cottage/art';
import { isOnWall, seatsOf, tilesOf, type Item, type Room, type RoomSize } from '@cottage/core';
import { Container, Sprite, Texture } from 'pixi.js';

import type { AssetLibrary } from './asset-library.ts';
import type { FlatImage } from './bake.worker.ts';
import type { Baker } from './baker.ts';
import type { Rect } from './camera.ts';
import { FixtureView } from './fixture-view.ts';
import { ItemView } from './item-view.ts';
import { MothView, type MothState, type PlacedMothState } from './moth-view.ts';
import type { PlacedSprite } from './placed-sprite.ts';
import { createSource, toBytes, type SheetTexture } from './textures.ts';

/** The item that the player is working on */
export interface Selection {
  id: string;
  /** Whether it is held somewhere it cannot stay. It is then drawn on top of everything, so that it is never lost. */
  isBlocked: boolean;
}

/** Something visible in the room, listed from back to front */
export interface Drawn {
  sprites: PlacedSprite[];
  item: ItemView | FixtureView | null;
  moth: MothView | null;
}

const FREE = hex('#fff3d6');
const BLOCKED = hex('#bd4938');
const BLOCKED_TINT = '#ffb3a3';
const BLOCKED_ALPHA = 0.75;

const toTexture = ({ width, height, data }: Omit<FlatImage, 'origin'>): Texture =>
  new Texture({ source: createSource(width, height, toBytes(data)) });

/** The room itself: everything in it, in the right order. Moths are guests, and belong to the stage. */
export class RoomView {
  /** Hidden until the first room is complete */
  readonly container = new Container({ visible: false });
  /** Shadows of moths and furniture on the floor */
  readonly shadows = new Container();
  /** Drawn over everything in the room */
  readonly overlays = new Container();
  size: RoomSize = { width: 0, depth: 0 };
  /** The space that the floor and the walls take up, in native pixels */
  bounds: Rect = { x: 0, y: 0, width: 1, height: 1 };
  drawn: Drawn[] = [];

  readonly #baker: Baker;
  readonly #library: AssetLibrary;
  readonly #onChange: () => void;
  readonly #shell = new Container();
  readonly #fixtures = new Container();
  readonly #marks = new Container();
  readonly #things = new Container({ sortableChildren: true });
  /** For whatever is held where it does not fit */
  readonly #held = new Container({ sortableChildren: true });
  readonly #freeMark = toTexture(drawTileMarker(FREE));
  readonly #blockedMark = toTexture(drawTileMarker(BLOCKED));
  readonly #hoveredTile = new Sprite({ texture: this.#freeMark, visible: false });

  readonly #views = new Map<string, ItemView | FixtureView>();
  #room: Room | null = null;
  #drawnShell = '';
  #isDrawingShell = false;
  #hovered: string | null = null;
  #selection: Selection | null = null;

  /** Calls `onChange` when a drawing is ready that was still missing */
  constructor(baker: Baker, library: AssetLibrary, onChange: () => void) {
    this.#baker = baker;
    this.#library = library;
    this.#onChange = onChange;
    this.container.addChild(
      this.#shell,
      this.#fixtures,
      this.shadows,
      this.#marks,
      this.#hoveredTile,
      this.#things,
      this.#held,
      this.overlays
    );
  }

  /** Shows another version of the room. Whatever stayed the same is not drawn again. */
  async setRoom(room: Room): Promise<void> {
    this.#room = room;

    await Promise.all([this.#updateItems(room), this.#updateShell()]);
    this.container.visible = true;
  }

  /** Marks a tile and an item, for example the ones under the mouse */
  highlight(tile: { x: number; y: number } | null, item: string | null): void {
    this.#hovered = item;
    this.#hoveredTile.visible = tile !== null;

    if (tile) {
      this.#placeMark(this.#hoveredTile, tile);
    }

    this.#showSelection();
  }

  select(selection: Selection | null): void {
    this.#selection = selection;
    this.#showSelection();
  }

  /** Finds out where a seat is. A moth whose seat does not exist stands on the floor. */
  resolveSeat(state: MothState): PlacedMothState {
    const host = state.seat && this.#views.get(state.seat.item);
    const seat = host instanceof ItemView ? seatsOf(host.item, host.asset)[state.seat!.index] : null;

    return seat
      ? { ...state, position: seat.position, direction: directionOf(seat.facing), height: seat.height }
      : { ...state, seat: null, height: 0 };
  }

  /** Puts everything in the right order, and lists what is visible from back to front */
  arrange(moths: Iterable<MothView>): void {
    const views = [...this.#views.values()];
    const isHeld = ({ item: { id } }: ItemView | FixtureView): boolean =>
      (this.#selection?.isBlocked ?? false) && this.#selection?.id === id;

    const onFloor: (ItemView | MothView)[] = [];
    const held: ItemView[] = [];
    const hosted = new Map<ItemView, (ItemView | MothView)[]>();

    this.drawn = [];

    for (const view of views.filter((candidate) => candidate instanceof FixtureView)) {
      const layer = isHeld(view) ? this.#held : this.#fixtures;

      if (view.container.parent !== layer) {
        layer.addChild(view.container);
      }

      this.drawn.push({ sprites: [view.view], item: view, moth: null });
    }

    for (const thing of [...views.filter((view) => view instanceof ItemView), ...moths]) {
      const hostId = thing instanceof ItemView ? thing.item.on : thing.state.seat?.item;
      const host = hostId === undefined ? undefined : this.#views.get(hostId);

      if (thing instanceof ItemView && isHeld(thing)) {
        held.push(thing);
      } else if (host instanceof ItemView && host !== thing) {
        hosted.set(host, [...(hosted.get(host) ?? []), thing]);
      } else {
        onFloor.push(thing);
      }
    }

    const stack = (things: readonly (ItemView | MothView)[], layer: Container, height: number): void => {
      paintOrder(things, ({ box }) => box).forEach((thing, index) => {
        if (thing.container.parent !== layer) {
          layer.addChild(thing.container);
        }

        thing.container.zIndex = index;

        if (thing instanceof MothView) {
          this.drawn.push({ sprites: [thing.placed], item: null, moth: thing });

          return;
        }

        const guests = hosted.get(thing) ?? [];

        this.#placeItem(thing, height);
        thing.setOccupied(guests.flatMap((guest) => (guest instanceof MothView ? guest.state.seat?.index ?? [] : [])));
        this.drawn.push({ sprites: [thing.view], item: thing, moth: null });
        stack(guests, thing.hosted, height + (thing.asset.surface ?? 0));

        if (thing.isOccupied && thing.front) {
          this.drawn.push({ sprites: [thing.front], item: thing, moth: null });
        }
      });
    };

    stack(onFloor, this.#things, 0);

    for (const view of held) {
      const host = view.item.on === undefined ? undefined : this.#views.get(view.item.on);

      stack([view], this.#held, host instanceof ItemView ? host.asset.surface ?? 0 : 0);
    }
  }

  #placeItem(view: ItemView, height: number): void {
    // Shadows on the floor are below everything, but the shadow of a lamp falls on the table it stands on
    const layer = height ? view.container : this.shadows;

    if (view.shadow.parent !== layer) {
      layer.addChildAt(view.shadow, 0);
      view.place(height);
    }
  }

  /**
   * Shows everything that is ready right away. Whatever still has to be downloaded follows by itself, so that one slow
   * image never holds up the rest of the room.
   */
  async #updateItems(room: Room): Promise<void> {
    const ids = new Set(room.items.map(({ id }) => id));

    this.#views.forEach((view, id) => {
      if (!ids.has(id)) {
        view.destroy();
        this.#views.delete(id);
      }
    });

    const missing = room.items.filter((item) => !this.#show(item));

    this.#showSelection();
    this.#onChange();

    await Promise.all(missing.map(async (item) => {
      const asset = this.#findAsset(item);
      const texture = asset && await this.#library.load(asset, item.variant);

      // It may have changed again, or left, in the meantime
      if (texture && this.#room?.items.includes(item)) {
        this.#replace(item, texture);
        this.#showSelection();
        this.#onChange();
      }
    }));
  }

  /** Shows an item as well as possible without waiting. Returns whether that is good enough. */
  #show(item: Item): boolean {
    const asset = this.#findAsset(item);
    const known = this.#views.get(item.id);

    if (!asset) {
      // One missing piece should not keep anyone out of the room
      console.warn(`Skipped unknown item: ${item.type}`);

      return true;
    }

    if (known?.item === item) {
      return true;
    }

    const texture = this.#library.find(asset, item.variant);

    if (texture) {
      this.#replace(item, texture);
    } else if (known?.item.type === item.type) {
      // Already moves along, even if its new colour or its image has yet to arrive
      this.#replace(item, known.texture);
    }

    return texture !== null;
  }

  #replace(item: Item, texture: SheetTexture): void {
    const known = this.#views.get(item.id);

    if (known?.item === item && known.texture === texture) {
      return;
    }

    known?.destroy();
    this.#views.set(item.id, isOnWall(item)
      ? new FixtureView(item, texture)
      : new ItemView(item, this.#library.findFurniture(item.type)!, texture));
  }

  #findAsset(item: Item): FurnitureAsset | FixtureAsset | undefined {
    return isOnWall(item) ? this.#library.findFixture(item.type) : this.#library.findFurniture(item.type);
  }

  /**
   * Draws the floor and the walls until they match the room. That takes longer than moving a sprite, so while a window is
   * being dragged, this skips the places it has already left.
   */
  async #updateShell(): Promise<void> {
    if (this.#isDrawingShell) {
      return;
    }

    this.#isDrawingShell = true;

    try {
      for (;;) {
        const shell = this.#describeShell(this.#room!);
        const key = JSON.stringify(shell);

        if (key === this.#drawnShell) {
          return;
        }

        const image = await this.#baker.shell(shell);
        const { width, height, origin } = image;
        const sprite = new Sprite(toTexture(image));

        sprite.position.set(-origin.x, -origin.y);
        this.#shell.removeChildren().forEach((child) => child.destroy({ texture: true, textureSource: true }));
        this.#shell.addChild(sprite);
        this.#drawnShell = key;
        this.size = shell.size;
        this.bounds = { x: -origin.x, y: -origin.y, width, height };
        this.#onChange();
      }
    } finally {
      this.#isDrawingShell = false;
    }
  }

  #describeShell({ size, finishes, items }: Room): RoomShell {
    const fixtures = items.filter(isOnWall).flatMap(({ type, wall, start }) => {
      const fixture = this.#library.findFixture(type);

      return fixture ? [{ kind: fixture.kind, width: fixture.width, glass: fixture.glass, wall, start }] : [];
    });

    // The order does not matter for the drawing, so it should not cause another one
    return { size, finishes, fixtures: fixtures.toSorted((a, b) => a.wall.localeCompare(b.wall) || a.start - b.start) };
  }

  #showSelection(): void {
    const selected = this.#selection && this.#views.get(this.#selection.id);

    this.#views.forEach((view) => {
      const isBlocked = view === selected && this.#selection!.isBlocked;

      view.isHighlighted = view === selected || view.item.id === this.#hovered;
      view.container.alpha = isBlocked ? BLOCKED_ALPHA : 1;
      view.container.tint = isBlocked ? BLOCKED_TINT : '#ffffff';
    });

    this.#marks.removeChildren().forEach((mark) => mark.destroy());

    if (selected instanceof ItemView && selected.item.on === undefined) {
      for (const tile of tilesOf(selected.item, this.#library.catalogue)) {
        this.#marks.addChild(this.#placeMark(
          new Sprite(this.#selection!.isBlocked ? this.#blockedMark : this.#freeMark),
          tile
        ));
      }
    }
  }

  #placeMark(mark: Sprite, tile: { x: number; y: number }): Sprite {
    const { x, y } = project(tile.x, tile.y);

    mark.position.set(x - mark.texture.width / 2, y);

    return mark;
  }
}
