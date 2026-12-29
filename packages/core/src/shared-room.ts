import { applyCommand, isRefused, type Command, type Refused, type Rules } from './command.ts';
import { OWNS_EVERYTHING } from './inventory.ts';
import { isSameRoom, type Room } from './room.ts';

/** An edit that the player already sees, but that the authority has not answered yet */
interface Pending {
  number: number;
  command: Command;
  /** The room right after it, or null if someone else has made it impossible in the meantime */
  room: Room | null;
}

/** Takes back the edit with this number */
interface Step {
  number: number;
  command: Command;
}

/**
 * A room that someone else has the last word on. The player sees their own edits right away, and they disappear again if
 * they turn out not to be allowed. Never changed in place.
 */
export interface SharedRoom {
  /** What the player sees: everything that is certain, with their own edits on top */
  room: Room;
  /** Everything that the authority has agreed to */
  confirmed: Room;
  /** Oldest first */
  pending: readonly Pending[];
  /** Most recent last */
  undo: readonly Step[];
  redo: readonly Step[];
}

export const shareRoom = (room: Room): SharedRoom => ({ room, confirmed: room, pending: [], undo: [], redo: [] });

/** Edits that have been agreed to are not up for discussion, whatever this player owns */
const agreed = ({ catalogue }: Rules): Rules => ({ catalogue, inventory: OWNS_EVERYTHING });

/** Puts the edits that have not been answered on top of what is certain */
const replay = (shared: SharedRoom, rules: Rules): SharedRoom => {
  let room = shared.confirmed;

  const pending = shared.pending.map(({ number, command }): Pending => {
    const result = applyCommand(room, command, rules);

    if (isRefused(result)) {
      return { number, command, room: null };
    }

    room = result.room;

    return { number, command, room };
  });

  return { ...shared, room, pending };
};

const perform = (
  shared: SharedRoom,
  { number, command }: Step,
  rules: Rules
): { shared: SharedRoom; back: Step } | Refused => {
  const result = applyCommand(shared.room, command, rules);

  return isRefused(result) ? result : {
    shared: { ...shared, room: result.room, pending: [...shared.pending, { number, command, room: result.room }] },
    back: { number, command: result.undo }
  };
};

/** Changes the room. The number tells this edit apart from the others, and has to go up every time. */
export const editShared = (shared: SharedRoom, number: number, command: Command, rules: Rules): SharedRoom | Refused => {
  const result = perform(shared, { number, command }, rules);

  return isRefused(result) ? result : { ...result.shared, undo: [...shared.undo, result.back], redo: [] };
};

/**
 * Takes the last step back. Undoing is an edit like any other, so it can be refused, for example because someone else has
 * put something in the way. Returns the same room if there is nothing to undo.
 */
export const undoShared = (shared: SharedRoom, number: number, rules: Rules): SharedRoom | Refused => {
  const step = shared.undo.at(-1);
  const result = step && perform(shared, { number, command: step.command }, rules);

  if (!result || isRefused(result)) {
    return result ?? shared;
  }

  return { ...result.shared, undo: shared.undo.slice(0, -1), redo: [...shared.redo, result.back] };
};

/** Takes back the last undo */
export const redoShared = (shared: SharedRoom, number: number, rules: Rules): SharedRoom | Refused => {
  const result = undoShared({ ...shared, undo: shared.redo, redo: shared.undo }, number, rules);

  return isRefused(result) ? result : { ...result, undo: result.redo, redo: result.undo };
};

/** The authority agreed to the oldest edit of this player. Returns null if that makes no sense. */
export const confirmEdit = (shared: SharedRoom, number: number): SharedRoom | null => {
  const [first, ...pending] = shared.pending;

  return first?.number === number && first.room ? { ...shared, confirmed: first.room, pending } : null;
};

/** The authority refused an edit of this player */
export const rejectEdit = (shared: SharedRoom, number: number, rules: Rules): SharedRoom => {
  const isOther = (step: { number: number }): boolean => step.number !== number;

  return replay({
    ...shared,
    pending: shared.pending.filter(isOther),
    undo: shared.undo.filter(isOther),
    redo: shared.redo.filter(isOther)
  }, rules);
};

/** Someone else changed the room. Returns null if that is not possible, because this copy of the room is not right. */
export const receiveEdit = (shared: SharedRoom, command: Command, rules: Rules): SharedRoom | null => {
  const result = applyCommand(shared.confirmed, command, agreed(rules));

  return isRefused(result) ? null : replay({ ...shared, confirmed: result.room }, rules);
};

/** Starts again from a new copy of the room. Keeps the edits after `answered`, which nobody has seen yet. */
export const refreshRoom = (shared: SharedRoom, room: Room, answered: number, rules: Rules): SharedRoom =>
  replay({ ...shared, confirmed: room, pending: shared.pending.filter(({ number }) => number > answered) }, rules);

/**
 * Finds out how many edits of this player a copy of the room contains, if it comes from someone who does not know their
 * numbers. Returns the number of the last one, or 0 if it contains none or if somebody else has changed the room since.
 */
export const lastEditIn = ({ pending }: SharedRoom, room: Room): number =>
  pending.findLast((edit) => edit.room !== null && isSameRoom(edit.room, room))?.number ?? 0;
