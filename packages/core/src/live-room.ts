import { isAvatar, type Wardrobe } from './avatar.ts';
import { applyCommand, isRefused, type Command, type Rules } from './command.ts';
import { everyTile, isSameTile, type Tile } from './grid.ts';
import { advance, createMoth, directMoth, directNear, settleMoth, type Moth, type MothAction, type Surroundings } from './moth.ts';
import type {
  ChatMessage,
  Introduction,
  LiveEvent,
  LiveRefusal,
  NumberedAction,
  Role,
  Visitor
} from './protocol.ts';
import { blockedTiles, doorTiles, type Room } from './room.ts';

/** Enough to catch up after a lost connection */
const MESSAGES_KEPT = 50;

/** How often one visitor can do something that everyone notices */
const LIMITS = {
  say: { most: 6, seconds: 10 },
  introduce: { most: 20, seconds: 10 },
  wave: { most: 10, seconds: 10 }
} as const;

type Limited = keyof typeof LIMITS;

interface Resident {
  visitor: Visitor;
  /** The number of the last action that was handled */
  answered: number;
  /** The last message from before this visitor came in, which is none of their business */
  heardFrom: number;
  /** When they last did something that is limited */
  recent: Record<Limited, number[]>;
}

/** What has to be saved of a live room */
export interface LiveContent {
  room: Room;
  /** How many visitors the owner lets in at once. Whoever opens the door has to keep to it. */
  visitorLimit: number;
}

export interface LiveRoomOptions extends LiveContent {
  rules: Rules;
  wardrobe: Wardrobe;
  /** The time in milliseconds, which never runs backwards */
  now: () => number;
  /** Passes on what happened to one visitor, or to everyone if there is no name on it */
  tell: (event: LiveEvent, to?: string) => void;
  /** The owner has changed something that should be saved */
  onChange: (content: LiveContent) => void;
}

/**
 * A room with visitors in it, and the authority on everything that happens there. Knows nothing about connections, so it
 * runs on the server as well as in the browser of someone who is alone.
 *
 * Moths only move when somebody looks: it catches up before it does anything else, so an idle room takes no time at all.
 */
export class LiveRoom {
  readonly #options: LiveRoomOptions;
  readonly #residents = new Map<string, Resident>();
  #room: Room;
  #visitorLimit: number;
  #time: number;
  #messages: readonly ChatMessage[] = [];
  #lastMessage = 0;

  constructor(options: LiveRoomOptions) {
    this.#options = options;
    this.#room = options.room;
    this.#visitorLimit = options.visitorLimit;
    this.#time = options.now();
  }

  get room(): Room {
    return this.#room;
  }

  /** Anyone who is not here is a guest */
  roleOf(id: string): Role {
    return this.#residents.get(id)?.visitor.role ?? 'guest';
  }

  /** Lets someone in through the door, and walks them to the middle of the room */
  join(id: string, role: Role, { name, avatar }: Introduction): void {
    this.#catchUp();

    const { width, depth } = this.#room.size;
    const middle = { x: Math.floor(width / 2), y: Math.floor(depth / 2) };
    const moth = directNear(createMoth(this.#entrance()), middle, this.#surroundingsOf(id));
    const visitor: Visitor = { id, role, name, avatar, isAway: false, moth };

    this.#residents.set(id, {
      visitor,
      answered: 0,
      heardFrom: this.#lastMessage,
      recent: { say: [], introduce: [], wave: [] }
    });
    this.#tellOthers(id, { type: 'arrived', visitor });
    this.#welcome(id);
  }

  /** Keeps the moth of someone whose connection was lost */
  drop(id: string): void {
    this.#setAway(id, true);
  }

  /** Someone who was dropped has returned, and has missed everything since */
  resume(id: string): void {
    this.#catchUp();
    this.#setAway(id, false);
    this.#welcome(id);
  }

  leave(id: string): void {
    if (this.#residents.delete(id)) {
      this.#options.tell({ type: 'left', id });
    }
  }

  act(id: string, { number, action }: NumberedAction): void {
    const resident = this.#residents.get(id);

    // It may arrive twice if the connection was lost in the meantime
    if (!resident || number <= resident.answered) {
      return;
    }

    this.#catchUp();
    resident.answered = number;

    switch (action.type) {
      case 'walk':
      case 'sit':
      case 'touch':
        this.#move(resident, action);
        break;
      case 'wave':
        if (this.#allows(resident, 'wave')) {
          this.#options.tell({ type: 'waved', id });
        }

        break;
      case 'introduce':
        this.#introduce(resident, action);
        break;
      case 'say':
        this.#say(resident, action.text);
        break;
      case 'edit':
        this.#edit(resident, action.command);
        break;
      case 'limit':
        this.#limit(resident, action.visitors);
        break;
      case 'sync':
        this.#welcome(id);
        break;
    }
  }

  #move(resident: Resident, action: MothAction): void {
    const { visitor: { id, moth }, answered } = resident;
    const directed = directMoth(moth, action, this.#surroundingsOf(id));

    if (directed && directed !== moth) {
      this.#setMoth(resident, directed);
    } else {
      // The browser of this visitor may have thought that it was possible
      this.#options.tell({ type: 'moved', id, moth, answered }, id);
    }
  }

  #introduce(resident: Resident, { name, avatar }: Introduction): void {
    const { visitor } = resident;

    if (!isAvatar(avatar, this.#options.wardrobe) || !this.#allows(resident, 'introduce')) {
      return;
    }

    const { body, palette, hat, held } = avatar;

    resident.visitor = { ...visitor, name, avatar: { body, palette, hat, held } };
    this.#options.tell({ type: 'introduced', id: visitor.id, name, avatar: resident.visitor.avatar });
  }

  #say(resident: Resident, text: string): void {
    const { visitor: { id, name } } = resident;

    if (!this.#allows(resident, 'say')) {
      this.#refuse(resident, 'too-fast');

      return;
    }

    const message = { number: ++this.#lastMessage, by: id, name, text };

    this.#messages = [...this.#messages, message].slice(-MESSAGES_KEPT);
    this.#options.tell({ type: 'said', message });
  }

  #edit(resident: Resident, command: Command): void {
    const { visitor: { id, role }, answered } = resident;

    if (role !== 'owner') {
      this.#refuse(resident, 'not-owner');

      return;
    }

    const before = this.#room;
    const result = applyCommand(before, command, this.#options.rules);

    if (isRefused(result)) {
      this.#refuse(resident, result.refusal);

      return;
    }

    this.#room = result.room;
    this.#options.tell({ type: 'edited', by: id, number: answered, command });

    for (const other of this.#residents.values()) {
      const { moth } = other.visitor;
      const settled = settleMoth(moth, before, this.#surroundingsOf(other.visitor.id));

      if (settled !== moth) {
        this.#setMoth(other, settled);
      }
    }

    this.#save();
  }

  #limit(resident: Resident, visitorLimit: number): void {
    if (resident.visitor.role !== 'owner') {
      this.#refuse(resident, 'not-owner');

      return;
    }

    this.#visitorLimit = visitorLimit;
    this.#options.tell({ type: 'limited', visitorLimit });
    this.#save();
  }

  #save(): void {
    this.#options.onChange({ room: this.#room, visitorLimit: this.#visitorLimit });
  }

  #refuse({ visitor: { id }, answered }: Resident, reason: LiveRefusal): void {
    this.#options.tell({ type: 'refused', number: answered, reason }, id);
  }

  #setMoth(resident: Resident, moth: Moth): void {
    resident.visitor = { ...resident.visitor, moth };
    this.#options.tell({ type: 'moved', id: resident.visitor.id, moth, answered: resident.answered });
  }

  #setAway(id: string, isAway: boolean): void {
    const resident = this.#residents.get(id);

    if (resident && resident.visitor.isAway !== isAway) {
      resident.visitor = { ...resident.visitor, isAway };
      this.#tellOthers(id, { type: 'away', id, isAway });
    }
  }

  #welcome(id: string): void {
    const resident = this.#residents.get(id);

    if (resident) {
      this.#options.tell({
        type: 'welcome',
        you: id,
        answered: resident.answered,
        room: this.#room,
        visitorLimit: this.#visitorLimit,
        visitors: [...this.#residents.values()].map(({ visitor }) => visitor),
        messages: this.#messages.filter(({ number }) => number > resident.heardFrom)
      }, id);
    }
  }

  #tellOthers(id: string, event: LiveEvent): void {
    for (const other of this.#residents.keys()) {
      if (other !== id) {
        this.#options.tell(event, other);
      }
    }
  }

  #allows({ recent }: Resident, limited: Limited): boolean {
    const { most, seconds } = LIMITS[limited];
    const times = recent[limited].filter((time) => time > this.#time - seconds * 1000);
    const isAllowed = times.length < most;

    recent[limited] = isAllowed ? [...times, this.#time] : times;

    return isAllowed;
  }

  /** Moves every moth to where it is by now */
  #catchUp(): void {
    const now = this.#options.now();
    const seconds = (now - this.#time) / 1000;

    this.#time = now;

    for (const resident of this.#residents.values()) {
      const { visitor } = resident;
      const moth = advance(visitor.moth, seconds, this.#room, this.#options.rules.catalogue);

      if (moth !== visitor.moth) {
        resident.visitor = { ...visitor, moth };
      }
    }
  }

  #surroundingsOf(id: string): Surroundings {
    const others = [...this.#residents.values()].filter(({ visitor }) => visitor.id !== id);

    return { room: this.#room, catalogue: this.#options.rules.catalogue, others: others.map(({ visitor }) => visitor.moth) };
  }

  /** The mat in front of the door */
  #entrance(): Tile {
    const { catalogue } = this.#options.rules;
    const blocked = blockedTiles(this.#room, catalogue);

    return doorTiles(this.#room, catalogue)[0]
      ?? everyTile(this.#room.size).find((tile) => !blocked.some((other) => isSameTile(tile, other)))
      ?? { x: 0, y: 0 };
  }
}
