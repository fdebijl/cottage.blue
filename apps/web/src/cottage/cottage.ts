import { MOTH_BODIES, WARDROBE, type MothLook } from '@cottage/art';
import {
  edit,
  isAvatar,
  isRefused,
  OWNS_EVERYTHING,
  redo,
  restoreRoom,
  startHistory,
  STARTER_ROOM,
  undo,
  type Command,
  type Finish,
  type History,
  type Inventory,
  type Refusal,
  type Refused,
  type Room,
  type Rules,
  type Surface
} from '@cottage/core';
import { Stage, type Insets, type Pictures } from '@cottage/render';

import { assets } from './assets.ts';
import { Decorator } from './decorator.ts';
import { Player } from './player.ts';
import { load, setAside, store, watch } from './saves.ts';

/** What the player is doing: hanging out, decorating the room, or dressing their moth */
export type Mode = 'visit' | 'decorate' | 'dress';

export interface CottageState {
  room: Room;
  look: MothLook;
  mode: Mode;
  /** The item that the player is working on */
  selected: string | null;
  canUndo: boolean;
  canRedo: boolean;
  /** Shows the whole room on a phone, instead of a part that is easier to tap */
  isZoomedOut: boolean;
  /** False if the last change could not be saved */
  isSaved: boolean;
  /** Something the player should know. The number tells the same message apart when it appears twice. */
  notice: { text: string; number: number } | null;
}

const STARTER_LOOK: MothLook = { body: 'luna', palette: MOTH_BODIES.luna.palette, hat: null, held: 'mug' };

const REFUSALS: Partial<Record<Refusal | 'no-space' | 'no-turn', string>> = {
  'outside': 'That does not fit in the room.',
  'occupied': 'Something is already there.',
  'wrong-place': 'It cannot stand there.',
  'blocks-door': 'Keep the door clear, so that friends can come in.',
  'last-door': 'Every cottage needs a door.',
  'not-owned': 'You do not have any more of those.',
  'no-space': 'There is no space left for that.',
  'no-turn': 'There is no space to turn it.'
};

/** Reads the save by the same rules as a player. Keeps a copy of whatever does not make it through. */
const restore = (rules: Rules): { room: Room; look: MothLook } | null => {
  const save = load();
  const restored = save && restoreRoom(save.room, STARTER_ROOM.finishes, rules);

  if (!restored || restored.lost) {
    setAside();
  }

  if (restored?.lost) {
    console.warn(`Left out ${restored.lost} items that are not allowed in this room`);
  }

  return restored && { room: restored.room, look: isAvatar(save.avatar, WARDROBE) ? save.avatar : STARTER_LOOK };
};

/** The room of the player, and everything they can do in it. The user interface only knows this class. */
export class Cottage {
  readonly inventory: Inventory = OWNS_EVERYTHING;
  readonly #stage: Stage;
  readonly #rules: Rules;
  readonly #player: Player;
  readonly #decorator: Decorator;
  readonly #listeners = new Set<() => void>();
  #history: History;
  #state: CottageState;

  static async create(container: HTMLElement): Promise<Cottage> {
    const stage = await Stage.create(container, assets);
    const rules = { catalogue: stage.catalogue, inventory: OWNS_EVERYTHING };
    const { room, look } = restore(rules) ?? { room: STARTER_ROOM, look: STARTER_LOOK };
    const cottage = new Cottage(stage, rules, room, look);

    await cottage.#open();
    watch(() => cottage.#follow());

    return cottage;
  }

  private constructor(stage: Stage, rules: Rules, room: Room, look: MothLook) {
    this.#stage = stage;
    this.#rules = rules;
    this.#history = startHistory(room);
    this.#player = new Player(stage, assets.manifest, room);
    this.#state = {
      room,
      look,
      mode: 'visit',
      selected: null,
      canUndo: false,
      canRedo: false,
      isZoomedOut: false,
      isSaved: true,
      notice: null
    };
    this.#decorator = new Decorator({
      stage,
      rules,
      room: () => this.#history.room,
      run: (command) => this.run(command),
      refuse: (reason) => this.#refuse(reason),
      onSelect: (selected) => this.#set({ selected })
    });

    const isDecorating = (): boolean => this.#state.mode === 'decorate';

    stage.events.onFrame = (seconds) => this.#player.tick(seconds);
    stage.events.onTap = (hit) => (isDecorating() ? this.#decorator.tap(hit) : this.#player.tap(hit));
    stage.events.onHover = (hit) => (isDecorating() ? this.#decorator.hover(hit) : this.#player.hover(hit));
    stage.events.onDragStart = (hit, isMouse) => isDecorating() && this.#decorator.startDrag(hit, isMouse);
    stage.events.onDrag = (point) => this.#decorator.drag(point);
    stage.events.onDragEnd = (isDropped) => this.#decorator.endDrag(isDropped);
  }

  readonly subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener);

    return () => this.#listeners.delete(listener);
  };

  readonly getState = (): CottageState => this.#state;

  get catalogue(): Rules['catalogue'] {
    return this.#rules.catalogue;
  }

  get pictures(): Pictures {
    return this.#stage.pictures;
  }

  get stats(): Stage['stats'] {
    return this.#stage.stats;
  }

  setInsets(insets: Insets): void {
    this.#stage.setInsets(insets);
  }

  setMode(mode: Mode): void {
    if (mode === this.#state.mode) {
      return;
    }

    if (mode === 'decorate') {
      this.#player.halt();
    }

    this.#decorator.select(null);
    this.#stage.setDecorating(mode === 'decorate');
    this.setZoomedOut(false);
    this.#set({ mode, notice: null });
  }

  setZoomedOut(isZoomedOut: boolean): void {
    this.#stage.setCameraMode(isZoomedOut ? 'room' : 'auto');
    this.#set({ isZoomedOut });
  }

  setLook(look: MothLook): void {
    this.#set({ look });
    this.#save();
    this.#player.setLook(look).catch(console.error);
  }

  /** Changes the room if the rules allow it, and tells the player if they do not */
  run(command: Command): boolean {
    return this.#accept(edit(this.#history, command, this.#rules));
  }

  undo(): void {
    this.#accept(undo(this.#history, this.#rules));
  }

  redo(): void {
    this.#accept(redo(this.#history, this.#rules));
  }

  add(type: string): void {
    this.#decorator.add(type);
  }

  /** Selects an item of this type in the room, or the next one if one of them is selected already */
  selectNext(type: string): void {
    this.#decorator.selectNext(type);
  }

  deselect(): void {
    this.#decorator.select(null);
  }

  turn(): void {
    this.#decorator.turn();
  }

  recolour(variant: string): void {
    this.#decorator.recolour(variant);
  }

  putAway(): void {
    this.#decorator.putAway();
  }

  /** Gives several surfaces the same finish in one step */
  paint(surfaces: readonly Surface[], finish: Finish): void {
    const { finishes } = this.#history.room;
    const commands = surfaces
      .filter((surface) => finishes[surface].type !== finish.type || finishes[surface].variant !== finish.variant)
      .map((surface): Command => ({ type: 'paint', surface, finish }));

    if (commands.length) {
      this.run(commands.length === 1 ? commands[0]! : { type: 'batch', commands });
    }
  }

  /** Handles a key while decorating. Returns whether it did something. */
  press({ key, ctrlKey, metaKey, shiftKey, altKey }: KeyboardEvent): boolean {
    if (this.#state.mode !== 'decorate' || altKey) {
      return false;
    }

    if (ctrlKey || metaKey) {
      const letter = key.toLowerCase();

      if (letter === 'z' && !shiftKey) {
        this.undo();
      } else if (letter === 'y' || letter === 'z') {
        this.redo();
      } else {
        return false;
      }

      return true;
    }

    if (this.#decorator.press(key)) {
      return true;
    }

    if (key === 'Escape') {
      this.setMode('visit');

      return true;
    }

    return false;
  }

  async #open(): Promise<void> {
    await Promise.all([this.#stage.setRoom(this.#history.room), this.#player.setLook(this.#state.look)]);
    this.#player.enter();
  }

  /** Shows what another tab has saved. Otherwise, the next change in this tab would undo everything done there. */
  #follow(): void {
    const saved = restore(this.#rules);

    if (saved) {
      this.#show(startHistory(saved.room));
      this.#set({ look: saved.look });
      this.#player.setLook(saved.look).catch(console.error);
    }
  }

  /** Shows and saves the outcome of a command */
  #accept(result: History | Refused): boolean {
    if (isRefused(result)) {
      this.#refuse(result.refusal);

      return false;
    }

    this.#show(result);
    this.#save();

    return true;
  }

  #show(history: History): void {
    const { room, undo: undone, redo: redone } = history;

    this.#history = history;
    this.#stage.setRoom(room).catch(console.error);
    this.#player.setRoom(room);
    this.#set({ room, canUndo: undone.length > 0, canRedo: redone.length > 0, notice: null });
    this.#decorator.refresh();
  }

  #refuse(reason: Refusal | 'no-space' | 'no-turn'): void {
    const text = REFUSALS[reason] ?? 'That did not work.';

    this.#set({ notice: { text, number: (this.#state.notice?.number ?? 0) + 1 } });
  }

  #save(): void {
    this.#set({ isSaved: store(this.#history.room, this.#state.look) });
  }

  #set(changes: Partial<CottageState>): void {
    this.#state = { ...this.#state, ...changes };
    this.#listeners.forEach((listener) => listener());
  }
}
