import { directionOf, WARDROBE, type MothLook } from '@cottage/art';
import {
  advance,
  blockedTiles,
  directMoth,
  hasSameGoal,
  isAvatar,
  isSameTile,
  type Avatar,
  type Catalogue,
  type Moth,
  type MothAction,
  type Position,
  type Room,
  type Visitor
} from '@cottage/core';
import type { Stage } from '@cottage/render';

/** The moth of the player keeps this name on the stage, whatever the server calls it after coming in again */
export const YOU = 'you';

/** How quickly a moth glides to where it should be. Higher is faster. */
const CATCH_UP_SPEED = 9;
/** Anything further than this many tiles is a jump, and not worth hiding */
const LONGEST_GLIDE = 2;

interface Member {
  visitor: Visitor;
  /** How far it is drawn from where it is, to hide small corrections */
  drift: Position;
}

export interface CrowdOptions {
  stage: Stage;
  catalogue: Catalogue;
  /** The room as the player sees it now */
  room: () => Room;
  onChange: (visitors: readonly Visitor[]) => void;
}

const isSameAvatar = (a: Avatar, b: Avatar): boolean =>
  a.body === b.body && a.palette === b.palette && a.hat === b.hat && a.held === b.held;

/** Someone with a newer version of the game may wear something that does not exist here */
const toLook = (avatar: Avatar): MothLook =>
  (isAvatar(avatar, WARDROBE) ? avatar : { body: 'luna', palette: 'sage', hat: null, held: null });

/**
 * Everyone in the room. The server only says where a moth is going, and this works out where it is on every frame, by the
 * same rules. The moth of the player does not wait for the server at all.
 */
export class Crowd {
  readonly #options: CrowdOptions;
  readonly #members = new Map<string, Member>();
  #you = '';
  /** The number of the last action that sent the moth of the player somewhere */
  #directed = 0;
  #time = performance.now();

  constructor(options: CrowdOptions) {
    this.#options = options;
    options.stage.follow(YOU);
  }

  get you(): string {
    return this.#you;
  }

  get isWalking(): boolean {
    return (this.#members.get(this.#you)?.visitor.moth.path.length ?? 0) > 0;
  }

  /** The name of a moth on the stage */
  keyOf(id: string): string {
    return id === this.#you ? YOU : id;
  }

  /** Starts again with a list from the server. Moths that were here already stay, and only move. */
  welcome(you: string, visitors: readonly Visitor[]): void {
    const { stage } = this.#options;
    const previous = new Map([...this.#members].map(([id, member]) => [this.keyOf(id), member]));

    this.#you = you;
    this.#directed = 0;
    this.#time = performance.now();
    this.#members.clear();

    for (const visitor of visitors) {
      const key = this.keyOf(visitor.id);
      const known = previous.get(key);
      const member = { visitor, drift: { x: 0, y: 0 } };

      this.#members.set(visitor.id, member);
      previous.delete(key);

      if (known && isSameAvatar(known.visitor.avatar, visitor.avatar)) {
        this.#show(member);
      } else {
        this.#dress(member);
      }
    }

    previous.forEach((_, key) => stage.removeMoth(key));
    this.#report();
  }

  arrive(visitor: Visitor): void {
    const member = { visitor, drift: { x: 0, y: 0 } };

    this.#members.set(visitor.id, member);
    this.#dress(member);
    this.#report();
  }

  leave(id: string): void {
    if (this.#members.delete(id)) {
      this.#options.stage.removeMoth(id);
      this.#report();
    }
  }

  /** Changes what others know about someone */
  update(id: string, changes: Partial<Pick<Visitor, 'name' | 'avatar' | 'isAway'>>): void {
    const member = this.#members.get(id);

    if (!member) {
      return;
    }

    const { avatar } = member.visitor;

    member.visitor = { ...member.visitor, ...changes };

    if (changes.avatar && !isSameAvatar(avatar, changes.avatar)) {
      this.#dress(member);
    } else {
      this.#show(member);
    }

    this.#report();
  }

  /** The server sent a moth somewhere. `answered` is the last action of its player that the server knew about. */
  move(id: string, moth: Moth, answered: number): void {
    const member = this.#members.get(id);

    if (!member) {
      return;
    }

    this.advance();

    if (id === this.#you && (answered < this.#directed || this.#isOnTheWay(member.visitor.moth, moth))) {
      return;
    }

    const { x, y } = this.#positionOf(member);
    const drift = { x: x - moth.position.x, y: y - moth.position.y };
    const isShort = !moth.seat && !member.visitor.moth.seat && Math.hypot(drift.x, drift.y) < LONGEST_GLIDE;

    member.visitor = { ...member.visitor, moth };
    member.drift = isShort ? drift : { x: 0, y: 0 };
    this.#show(member);
  }

  /** Sends the moth of the player somewhere, before the server has heard about it. Returns whether that is possible. */
  direct(action: MothAction, number: number): boolean {
    const member = this.#members.get(this.#you);

    if (!member) {
      return false;
    }

    this.advance();

    const { room, catalogue } = this.#options;
    const others = [...this.#members.values()].filter((other) => other !== member).map(({ visitor }) => visitor.moth);
    const moth = directMoth(member.visitor.moth, action, { room: room(), catalogue, others });

    if (!moth || moth === member.visitor.moth) {
      return false;
    }

    this.#directed = number;
    member.visitor = { ...member.visitor, moth };
    this.#show(member);

    return true;
  }

  wave(id: string): void {
    this.#options.stage.interact(this.keyOf(id));
  }

  /** Moves everyone to where they are by now. Does not depend on frames, because a tab in the background has none. */
  advance(): void {
    const { room, catalogue, stage } = this.#options;
    const now = performance.now();
    const seconds = (now - this.#time) / 1000;

    this.#time = now;

    for (const member of this.#members.values()) {
      const { visitor: { id, moth }, drift } = member;

      if (!moth.path.length && !drift.x && !drift.y) {
        continue;
      }

      const next = advance(moth, seconds, room(), catalogue);
      const share = Math.hypot(drift.x, drift.y) < 0.01 ? 0 : Math.exp(-CATCH_UP_SPEED * seconds);

      member.visitor = { ...member.visitor, moth: next };
      member.drift = { x: drift.x * share, y: drift.y * share };
      this.#show(member);

      if (moth.errand?.type === 'touch' && !next.path.length) {
        stage.interact(this.keyOf(id));
      }
    }
  }

  /** Whether the moth of the player is going to the right place already, and only a little ahead of the server */
  #isOnTheWay(moth: Moth, directed: Moth): boolean {
    const blocked = blockedTiles(this.#options.room(), this.#options.catalogue);

    return hasSameGoal(moth, directed)
      && !moth.path.some((tile) => blocked.some((other) => isSameTile(tile, other)));
  }

  #positionOf({ visitor: { moth: { position } }, drift }: Member): Position {
    return { x: position.x + drift.x, y: position.y + drift.y };
  }

  #stateOf(member: Member): Parameters<Stage['setMothState']>[1] {
    const { isAway, moth: { facing, path, seat } } = member.visitor;

    return { position: this.#positionOf(member), direction: directionOf(facing), isWalking: path.length > 0, seat, isAway };
  }

  #show(member: Member): void {
    this.#options.stage.setMothState(this.keyOf(member.visitor.id), this.#stateOf(member));
  }

  #dress(member: Member): void {
    const { id, avatar } = member.visitor;

    this.#options.stage.setMoth(this.keyOf(id), toLook(avatar), this.#stateOf(member)).catch(console.error);
  }

  #report(): void {
    this.#options.onChange([...this.#members.values()].map(({ visitor }) => visitor));
  }
}
