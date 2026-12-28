import { describe, expect, it } from 'vitest';

import { isRefused, type Command, type Refused } from './command.ts';
import { edit, redo, startHistory, undo, type History } from './history.ts';
import type { Room } from './room.ts';
import { onFloor, roomWith, RULES } from './test-rules.ts';

const unwrap = (result: History | Refused): History => {
  if (isRefused(result)) {
    throw new Error(`Refused: ${result.refusal}`);
  }

  return result;
};

const editAll = (room: Room, ...commands: Command[]): History =>
  commands.reduce((history, command) => unwrap(edit(history, command, RULES)), startHistory(room));

const place: Command = { type: 'place', item: onFloor('sofa', 0, 0) };
const move: Command = { type: 'move', id: 'sofa', to: { x: 3, y: 2, rotation: 1 } };

describe('history', () => {
  it('goes back and forth', () => {
    const edited = editAll(roomWith(), place, move);
    const once = unwrap(undo(edited, RULES));
    const twice = unwrap(undo(once, RULES));

    expect(once.room.items).toEqual([onFloor('sofa', 0, 0)]);
    expect(twice.room.items).toEqual([]);
    expect(unwrap(redo(unwrap(redo(twice, RULES)), RULES))).toEqual(edited);
  });

  it('forgets what was undone after a new edit', () => {
    const undone = unwrap(undo(editAll(roomWith(), place, move), RULES));

    expect(unwrap(edit(undone, { type: 'remove', id: 'sofa' }, RULES)).redo).toEqual([]);
  });

  it('stays the same if there is nothing to undo or redo', () => {
    const history = startHistory(roomWith());

    expect(undo(history, RULES)).toEqual(history);
    expect(redo(history, RULES)).toEqual(history);
  });

  it('refuses to undo if something else took the place', () => {
    const history = editAll(roomWith(), place, move);
    const crowded = { ...history, room: { ...history.room, items: [...history.room.items, onFloor('lamp', 0, 0)] } };

    expect(undo(crowded, RULES)).toEqual({ refusal: 'occupied' });
  });
});
