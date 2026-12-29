import { MOTH_BODIES, WARDROBE, type MothLook } from '@cottage/art';
import {
  cleanMessage,
  cleanName,
  confirmEdit,
  editShared,
  isAvatar,
  isRefused,
  lastEditIn,
  OWNS_EVERYTHING,
  receiveEdit,
  redoShared,
  refreshRoom,
  rejectEdit,
  restoreRoom,
  shareRoom,
  STARTER_ROOM,
  undoShared,
  VISITOR_LIMIT,
  type ChatMessage,
  type Command,
  type Finish,
  type Introduction,
  type Inventory,
  type LiveAction,
  type LiveEvent,
  type LiveRefusal,
  type NumberedAction,
  type Refused,
  type Role,
  type Room,
  type Rules,
  type SharedRoom,
  type Surface,
  type Visitor
} from '@cottage/core';
import { Stage, type Insets, type Pictures } from '@cottage/render';

import { Anchors } from './anchors.ts';
import { assets } from './assets.ts';
import { Crowd } from './crowd.ts';
import { Decorator } from './decorator.ts';
import type { Link, LinkEvents, LinkStatus } from './link.ts';
import { OnlineLink } from './online.ts';
import { Player } from './player.ts';
import { isHome, load, setAside, store, watch, type Changes, type Home } from './saves.ts';
import { playSolo } from './solo.ts';

/** What the player is doing: hanging out, decorating the room, or dressing their moth */
export type Mode = 'visit' | 'decorate' | 'dress';

export interface CottageState {
  status: LinkStatus;
  /** Whether this is the cottage of someone else */
  isVisiting: boolean;
  role: Role;
  room: Room;
  look: MothLook;
  name: string;
  /** Everyone in the room, including the player */
  visitors: readonly Visitor[];
  /** How many of them can be here at once */
  visitorLimit: number;
  /** Which of the visitors is the player */
  you: string;
  /** Everything that was said since the player came in, numbered by this browser */
  messages: readonly ChatMessage[];
  /** What the player is typing */
  draft: string;
  /** The messages that are still in the air, at most one for each visitor */
  bubbles: readonly ChatMessage[];
  /** The visitor that the player points at */
  met: string | null;
  /** Lets others in, or null if this cottage only exists in this browser */
  invitation: string | null;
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

type Reason = LiveRefusal | 'no-space' | 'no-turn' | 'offline' | 'no-server' | 'no-cottage';

const STARTER_LOOK: MothLook = { body: 'luna', palette: MOTH_BODIES.luna.palette, hat: null, held: 'mug' };

/** What the player wanted has happened already. That can only be news to a server that restarted in the meantime. */
const OLD_NEWS: readonly Reason[] = ['duplicate-item', 'unknown-item'];

const REFUSALS: Partial<Record<Reason, string>> = {
  'outside': 'That does not fit in the room.',
  'occupied': 'Something is already there.',
  'wrong-place': 'It cannot stand there.',
  'blocks-door': 'Keep the door clear, so that friends can come in.',
  'last-door': 'Every cottage needs a door.',
  'not-owned': 'You do not have any more of those.',
  'no-space': 'There is no space left for that.',
  'no-turn': 'There is no space to turn it.',
  'not-owner': 'Only the owner can change this room.',
  'too-fast': 'Slow down a little, so that everyone can keep up.',
  'offline': 'Wait a moment, you are not connected.',
  'no-server': 'The server cannot be reached. Try again later.',
  'no-cottage': 'Your cottage is no longer on the server, so your old invitation does not work any more.'
};

/** Waits until a player stops clicking through the options, in milliseconds */
const INTRODUCE_DELAY = 400;

/** Enough to read back */
const MESSAGES_KEPT = 200;

const VISIT = /^\/visit\/([\w-]+)\/?$/;

/** Long enough to read, in milliseconds */
const readingTime = (text: string): number => Math.min(10_000, 3500 + text.length * 60);

/** Reads the save by the same rules as a player. Keeps a copy of whatever does not make it through. */
const restore = (rules: Rules): { room: Room; look: MothLook; name: string; home: Home | null } => {
  const save = load();
  const restored = save?.room ? restoreRoom(save.room, STARTER_ROOM.finishes, rules) : null;

  if (!save || (save.room && !restored) || restored?.lost) {
    setAside();
  }

  if (restored?.lost) {
    console.warn(`Left out ${restored.lost} items that are not allowed in this room`);
  }

  return {
    room: restored?.room ?? STARTER_ROOM,
    look: isAvatar(save?.avatar, WARDROBE) ? save.avatar : STARTER_LOOK,
    name: typeof save?.name === 'string' ? cleanName(save.name) : '',
    home: isHome(save?.home) ? save.home : null
  };
};

/** The cottage that the player is in, and everything they can do there. The user interface only knows this class. */
export class Cottage {
  readonly inventory: Inventory = OWNS_EVERYTHING;
  readonly #stage: Stage;
  readonly #rules: Rules;
  readonly #crowd: Crowd;
  readonly #player: Player;
  readonly #decorator: Decorator;
  readonly #anchors: Anchors;
  readonly #listeners = new Set<() => void>();
  /** The cottage of someone else, or null at home */
  readonly #visited: string | null;
  #home: Home | null;
  #link: Link | null = null;
  #shared: SharedRoom;
  /** The number of the last action. It never starts again, so that no two actions are mistaken for each other. */
  #lastAction = 0;
  /** The number that the server gave to the last message that arrived */
  #lastHeard = 0;
  /** Messages of the player that have yet to appear in the chat, oldest first */
  #unheard: readonly { number: number; text: string }[] = [];
  #introduction: ReturnType<typeof setTimeout> | undefined;
  #isMoving = false;
  #state: CottageState;

  static async create(container: HTMLElement): Promise<Cottage> {
    const cottage = new Cottage(await Stage.create(container, assets), VISIT.exec(location.pathname)?.[1] ?? null);

    await cottage.#open();
    watch(() => cottage.#follow());

    return cottage;
  }

  private constructor(stage: Stage, visited: string | null) {
    this.#stage = stage;
    this.#rules = { catalogue: stage.catalogue, inventory: OWNS_EVERYTHING };

    const { room, look, name, home } = restore(this.#rules);

    this.#home = home;
    this.#visited = visited === home?.id ? null : visited;
    this.#shared = shareRoom(room);
    this.#anchors = new Anchors(stage);
    this.#state = {
      status: 'connecting',
      isVisiting: this.#visited !== null,
      role: this.#visited === null ? 'owner' : 'guest',
      room,
      look,
      name,
      visitors: [],
      visitorLimit: VISITOR_LIMIT.standard,
      you: '',
      messages: [],
      draft: '',
      bubbles: [],
      met: null,
      invitation: null,
      mode: 'visit',
      selected: null,
      canUndo: false,
      canRedo: false,
      isZoomedOut: false,
      isSaved: true,
      notice: null
    };
    this.#crowd = new Crowd({
      stage,
      catalogue: stage.catalogue,
      room: () => this.#shared.room,
      onChange: (visitors) => this.#set({ visitors })
    });
    this.#player = new Player({
      stage,
      catalogue: stage.catalogue,
      room: () => this.#shared.room,
      act: (action) => this.#act(action),
      isWalking: () => this.#crowd.isWalking,
      onMeet: (met) => met !== this.#state.met && this.#set({ met })
    });
    this.#decorator = new Decorator({
      stage,
      rules: this.#rules,
      room: () => this.#shared.room,
      run: (command) => this.run(command),
      refuse: (reason) => this.#refuse(reason),
      onSelect: (selected) => this.#set({ selected })
    });

    const isDecorating = (): boolean => this.#state.mode === 'decorate';

    stage.events.onFrame = () => {
      this.#crowd.advance();
      this.#player.tick();
    };
    stage.events.onTap = (hit) => (isDecorating() ? this.#decorator.tap(hit) : this.#player.tap(hit));
    stage.events.onHover = (hit) => (isDecorating() ? this.#decorator.hover(hit) : this.#player.hover(hit));
    stage.events.onDragStart = (hit, isMouse) => isDecorating() && this.#decorator.startDrag(hit, isMouse);
    stage.events.onDrag = (point) => this.#decorator.drag(point);
    stage.events.onDragEnd = (isDropped) => this.#decorator.endDrag(isDropped);
    stage.events.onDraw = () => this.#anchors.update();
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
    this.#anchors.setInsets(insets);
  }

  /** Keeps an element above the head of a visitor. Returns a function that lets go of it. */
  anchor(element: HTMLElement, visitor: string): () => void {
    return this.#anchors.add(element, this.#crowd.keyOf(visitor));
  }

  setMode(mode: Mode): void {
    if (mode === this.#state.mode || (mode === 'decorate' && this.#state.role !== 'owner')) {
      return;
    }

    this.#decorator.select(null);
    this.#stage.setDecorating(mode === 'decorate');
    this.#stage.highlight(null, null);
    this.setZoomedOut(false);
    this.#set({ mode, met: null, notice: null });
  }

  setZoomedOut(isZoomedOut: boolean): void {
    this.#stage.setCameraMode(isZoomedOut ? 'room' : 'auto');
    this.#set({ isZoomedOut });
  }

  setLook(look: MothLook): void {
    this.#set({ look });
    this.#save({ avatar: look });
    this.#introduceSoon();
  }

  setName(name: string): void {
    this.#set({ name });
    this.#save({ name });
    this.#introduceSoon();
  }

  setDraft(draft: string): void {
    this.#set({ draft });
  }

  /** Says what the player has typed to everyone in the room */
  say(): void {
    const text = cleanMessage(this.#state.draft);

    if (text && this.#act({ type: 'say', text })) {
      this.#unheard = [...this.#unheard, { number: this.#lastAction, text }];
      this.#set({ draft: '' });
    }
  }

  setVisitorLimit(visitors: number): void {
    if (this.#act({ type: 'limit', visitors })) {
      this.#set({ visitorLimit: visitors });
    } else {
      this.#refuse('offline');
    }
  }

  /** Moves the cottage to the server, so that friends can come in. Does nothing if it is there already. */
  async invite(): Promise<void> {
    if (this.#state.status !== 'solo' || this.#isMoving) {
      return;
    }

    // An edit that is made while the room is on its way would get lost
    this.#isMoving = true;

    try {
      const response = await fetch('/api/cottages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ room: this.#shared.room })
      });
      const home: unknown = response.ok ? await response.json() : null;

      if (!isHome(home)) {
        throw new Error(`The server answered with ${response.status}`);
      }

      this.#save({ home });
      this.#home = home;
      this.#connect();
    } catch (error) {
      console.error(error);
      this.#refuse('no-server');
    } finally {
      this.#isMoving = false;
    }
  }

  /** Changes the room if the rules allow it, and tells the player if they do not */
  run(command: Command): boolean {
    return this.#edit((number) => editShared(this.#shared, number, command, this.#rules));
  }

  undo(): void {
    this.#edit((number) => undoShared(this.#shared, number, this.#rules));
  }

  redo(): void {
    this.#edit((number) => redoShared(this.#shared, number, this.#rules));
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
    const { finishes } = this.#shared.room;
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

  /** At home, the copy in this browser is a good start while the server has yet to answer */
  async #open(): Promise<void> {
    const drawn = this.#visited === null ? this.#stage.setRoom(this.#shared.room) : null;

    this.#connect();
    await drawn;
  }

  /** Goes to the cottage where the player should be: that of someone else, their own on the server, or the one in here */
  #connect(): void {
    const events: LinkEvents = {
      onStatus: (status) => this.#setStatus(status),
      onEvent: (event) => this.#hear(event)
    };
    const destination = this.#visited === null ? this.#home : { id: this.#visited };

    this.#link?.close();
    // A room in this browser answers right away, which would be before there is a link
    this.#link = null;
    this.#set({ invitation: this.#home && this.#visited === null ? new URL(`/visit/${this.#home.id}`, location.href).href : null });

    if (destination) {
      this.#link = new OnlineLink(destination, () => this.#introduceYourself(), events);

      return;
    }

    // Nobody else is going to answer edits that were on their way somewhere
    this.#shared = { ...this.#shared, confirmed: this.#shared.room, pending: [] };
    this.#link = playSolo(this.#shared.room, this.#introduceYourself(), this.#rules, events);
  }

  #setStatus(status: LinkStatus): void {
    if (status === 'missing' && this.#visited === null) {
      this.#loseHome();
    } else {
      this.#set({ status });
    }
  }

  /** The copy in this browser is all that is left, unless another tab has found a new home already */
  #loseHome(): void {
    const { home } = restore(this.#rules);
    const isLost = home?.id === this.#home?.id;

    if (isLost) {
      // Keeps the key, in case the cottage ever comes back
      setAside();
      this.#save({ home: null });
    }

    this.#home = isLost ? null : home;
    this.#connect();

    if (isLost) {
      this.#refuse('no-cottage');
    }
  }

  #hear(event: LiveEvent): void {
    switch (event.type) {
      case 'welcome':
        this.#enter(event);
        break;
      case 'arrived':
        this.#crowd.arrive(event.visitor);
        break;
      case 'left':
        this.#crowd.leave(event.id);
        this.#set({ bubbles: this.#state.bubbles.filter(({ by }) => by !== event.id) });
        break;
      case 'away':
        this.#crowd.update(event.id, { isAway: event.isAway });
        break;
      case 'introduced':
        // The player may have changed again since
        if (event.id !== this.#crowd.you) {
          this.#crowd.update(event.id, { name: event.name, avatar: event.avatar });
        }

        break;
      case 'moved':
        this.#crowd.move(event.id, event.moth, event.answered);
        break;
      case 'waved':
        if (event.id !== this.#crowd.you) {
          this.#crowd.wave(event.id);
        }

        break;
      case 'said':
        this.#hearMessage(event.message);
        break;
      case 'edited':
        this.#takeIn(event.by === this.#crowd.you
          ? confirmEdit(this.#shared, event.number)
          : receiveEdit(this.#shared, event.command, this.#rules));
        break;
      case 'limited':
        this.#set({ visitorLimit: event.visitorLimit });
        break;
      case 'refused':
        this.#show(rejectEdit(this.#shared, event.number, this.#rules));
        this.#takeBack(event.number);

        if (!OLD_NEWS.includes(event.reason)) {
          this.#refuse(event.reason);
        }

        break;
    }
  }

  /** Starts again from everything the server knows, and tells it what it does not know yet */
  #enter({ you, answered, room, visitorLimit, visitors, messages }: Extract<LiveEvent, { type: 'welcome' }>): void {
    const { look, mode } = this.#state;
    const { name, avatar } = this.#introduceYourself();
    const yourself = visitors.find(({ id }) => id === you);
    const role = yourself?.role ?? 'guest';

    // Someone who had to come in again is new to the server, which has forgotten their messages and the numbers of their edits
    const isNew = you !== this.#crowd.you;
    const known = isNew ? Math.max(answered, lastEditIn(this.#shared, room)) : answered;

    if (isNew) {
      this.#lastHeard = 0;
    }

    this.#show(refreshRoom(this.#shared, room, known, this.#rules));
    this.#crowd.welcome(you, visitors.map((visitor) => (visitor.id === you ? { ...visitor, name, avatar: look } : visitor)));
    this.#set({ you, role, visitorLimit });
    messages.forEach((message) => this.#write(message));

    if (role !== 'owner' && mode === 'decorate') {
      this.setMode('visit');
    }

    this.#unheard = this.#unheard.filter(({ number }) => number > answered);

    const unanswered: NumberedAction[] = [
      ...this.#shared.pending.map(({ number, command }) => ({ number, action: { type: 'edit' as const, command } })),
      ...this.#unheard.map(({ number, text }) => ({ number, action: { type: 'say' as const, text } }))
    ];

    // The server ignores a number that is lower than the last one
    unanswered.toSorted((a, b) => a.number - b.number).forEach((action) => this.#link?.send(action));

    if (yourself && (yourself.name !== name || JSON.stringify(yourself.avatar) !== JSON.stringify(avatar))) {
      this.#introduceSoon();
    }
  }

  /** Adds a message to the chat, unless it is there already. Returns it with a number of its own. */
  #write(message: ChatMessage): ChatMessage | null {
    if (message.number <= this.#lastHeard) {
      return null;
    }

    const { messages } = this.#state;
    const written = { ...message, number: (messages.at(-1)?.number ?? 0) + 1 };

    this.#lastHeard = message.number;
    this.#set({ messages: [...messages, written].slice(-MESSAGES_KEPT) });

    return written;
  }

  /** Shows a message in the chat, and above the moth that says it */
  #hearMessage(message: ChatMessage): void {
    const bubble = this.#write(message);

    if (message.by === this.#crowd.you) {
      this.#unheard = this.#unheard.slice(1);
    }

    if (bubble) {
      this.#set({ bubbles: [...this.#state.bubbles.filter(({ by }) => by !== bubble.by), bubble] });
      setTimeout(
        () => this.#set({ bubbles: this.#state.bubbles.filter((other) => other !== bubble) }),
        readingTime(bubble.text)
      );
    }
  }

  /** Gives the player back what they tried to say, unless they are typing something else already */
  #takeBack(number: number): void {
    const refused = this.#unheard.find((message) => message.number === number);

    this.#unheard = this.#unheard.filter((message) => message !== refused);

    if (refused && !this.#state.draft) {
      this.#set({ draft: refused.text });
    }
  }

  #introduceYourself(): Introduction {
    const { name, look: { body, palette, hat, held } } = this.#state;

    return { name: cleanName(name), avatar: { body, palette, hat, held } };
  }

  /** Shows the player right away, and everyone else once they have made up their mind */
  #introduceSoon(): void {
    this.#crowd.update(this.#crowd.you, this.#introduceYourself());
    clearTimeout(this.#introduction);
    this.#introduction = setTimeout(() => this.#act({ type: 'introduce', ...this.#introduceYourself() }), INTRODUCE_DELAY);
  }

  /** Does something as the moth of the player. Returns whether that is possible. */
  #act(action: Exclude<LiveAction, { type: 'edit' }>): boolean {
    if (!this.#isConnected) {
      return false;
    }

    const number = ++this.#lastAction;

    if ((action.type === 'walk' || action.type === 'sit' || action.type === 'touch') && !this.#crowd.direct(action, number)) {
      return false;
    }

    if (action.type === 'wave') {
      this.#crowd.wave(this.#crowd.you);
    }

    this.#link?.send({ number, action });

    return true;
  }

  /** Shows, saves and sends the outcome of an edit */
  #edit(change: (number: number) => SharedRoom | Refused): boolean {
    if (!this.#isConnected || this.#isMoving) {
      this.#refuse('offline');

      return false;
    }

    const number = ++this.#lastAction;
    const result = change(number);

    if (isRefused(result)) {
      this.#refuse(result.refusal);

      return false;
    }

    const edit = result.pending.at(-1);

    this.#show(result);

    // There may have been nothing to undo
    if (edit?.number === number) {
      this.#link?.send({ number, action: { type: 'edit', command: edit.command } });
    }

    return true;
  }

  /** Takes in what the server says about the room, or asks for a new copy if this one turns out to be wrong */
  #takeIn(shared: SharedRoom | null): void {
    if (shared) {
      this.#show(shared);
    } else {
      this.#act({ type: 'sync' });
    }
  }

  #show(shared: SharedRoom): void {
    const { room, undo, redo } = shared;
    const hasChanged = room !== this.#state.room;

    this.#shared = shared;
    this.#set({ room, canUndo: undo.length > 0, canRedo: redo.length > 0 });

    if (hasChanged) {
      this.#set({ notice: null });
      this.#stage.setRoom(room).catch(console.error);
      this.#decorator.refresh();

      if (this.#visited === null) {
        this.#save({ room });
      }
    }
  }

  /** Follows what another tab has saved. Otherwise, the next change in this tab would undo everything done there. */
  #follow(): void {
    const hasNewRoom = this.#state.status === 'solo' && JSON.stringify(load()?.room) !== JSON.stringify(this.#shared.room);
    const { room, look, name, home } = restore(this.#rules);

    if (this.#visited === null && (hasNewRoom || home?.id !== this.#home?.id)) {
      this.#home = home;
      this.#shared = shareRoom(room);
      this.#connect();
    }

    if (name !== this.#state.name || JSON.stringify(look) !== JSON.stringify(this.#state.look)) {
      this.#set({ look, name });
      this.#introduceSoon();
    }
  }

  get #isConnected(): boolean {
    const { status } = this.#state;

    return status === 'solo' || status === 'online';
  }

  #refuse(reason: Reason): void {
    const text = REFUSALS[reason] ?? 'That did not work.';

    this.#set({ notice: { text, number: (this.#state.notice?.number ?? 0) + 1 } });
  }

  #save(changes: Changes): void {
    this.#set({ isSaved: store(changes) });
  }

  #set(changes: Partial<CottageState>): void {
    this.#state = { ...this.#state, ...changes };
    this.#listeners.forEach((listener) => listener());
  }
}
