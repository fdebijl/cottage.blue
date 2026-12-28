import { applyCommand, isRefused, type Command, type Refused, type Rules } from './command.ts';
import type { Room } from './room.ts';

/** A room, with the commands that go back and forth between its earlier and later versions */
export interface History {
  room: Room;
  /** Most recent last */
  undo: readonly Command[];
  redo: readonly Command[];
}

export const startHistory = (room: Room): History => ({ room, undo: [], redo: [] });

export const edit = (history: History, command: Command, rules: Rules): History | Refused => {
  const result = applyCommand(history.room, command, rules);

  return isRefused(result) ? result : { room: result.room, undo: [...history.undo, result.undo], redo: [] };
};

/**
 * Takes the last step back. Undoing is a command like any other, so it can be refused, for example because someone else
 * has put something in the way. Returns the same history if there is nothing to undo.
 */
export const undo = (history: History, rules: Rules): History | Refused => {
  const command = history.undo.at(-1);

  if (!command) {
    return history;
  }

  const result = applyCommand(history.room, command, rules);

  return isRefused(result)
    ? result
    : { room: result.room, undo: history.undo.slice(0, -1), redo: [...history.redo, result.undo] };
};

/** Takes back the last undo */
export const redo = ({ room, undo: undone, redo: redone }: History, rules: Rules): History | Refused => {
  const result = undo({ room, undo: redone, redo: undone }, rules);

  return isRefused(result) ? result : { room: result.room, undo: result.redo, redo: result.undo };
};
