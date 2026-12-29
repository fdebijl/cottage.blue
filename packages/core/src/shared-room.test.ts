import { describe, expect, it } from 'vitest';

import { applyCommand, isRefused, type Command, type Refused } from './command.ts';
import type { Room } from './room.ts';
import {
  confirmEdit,
  editShared,
  lastEditIn,
  receiveEdit,
  redoShared,
  refreshRoom,
  rejectEdit,
  shareRoom,
  undoShared,
  type SharedRoom
} from './shared-room.ts';
import { onFloor, roomWith, RULES } from './test-rules.ts';

const unwrap = <T extends object>(result: T | Refused | null): T => {
  if (!result || isRefused(result)) {
    throw new Error(`Refused: ${result?.refusal ?? 'out of step'}`);
  }

  return result as T;
};

const editAll = (room: Room, ...commands: Command[]): SharedRoom =>
  commands.reduce((shared, command, index) => unwrap(editShared(shared, index + 1, command, RULES)), shareRoom(room));

const place: Command = { type: 'place', item: onFloor('sofa', 0, 0) };
const move: Command = { type: 'move', id: 'sofa', to: { x: 3, y: 2, rotation: 1 } };
const lamp = (x: number, y: number): Command => ({ type: 'place', item: onFloor('lamp', x, y) });

describe('undo and redo', () => {
  it('go back and forth', () => {
    const edited = editAll(roomWith(), place, move);
    const once = unwrap(undoShared(edited, 3, RULES));
    const twice = unwrap(undoShared(once, 4, RULES));
    const again = unwrap(redoShared(unwrap(redoShared(twice, 5, RULES)), 6, RULES));

    expect(once.room.items).toEqual([onFloor('sofa', 0, 0)]);
    expect(twice.room.items).toEqual([]);
    expect(again.room).toEqual(edited.room);
    expect(again.undo).toHaveLength(2);
    expect(again.redo).toEqual([]);
  });

  it('sends every step as an ordinary edit', () => {
    const undone = unwrap(undoShared(editAll(roomWith(), place, move), 3, RULES));

    expect(undone.pending.at(-1)).toMatchObject({ number: 3, command: { type: 'move', id: 'sofa', to: { x: 0, y: 0, rotation: 0 } } });
  });

  it('forget what was undone after a new edit', () => {
    const undone = unwrap(undoShared(editAll(roomWith(), place, move), 3, RULES));

    expect(unwrap(editShared(undone, 4, { type: 'remove', id: 'sofa' }, RULES)).redo).toEqual([]);
  });

  it('do nothing if there is nothing to undo or redo', () => {
    const shared = shareRoom(roomWith());

    expect(undoShared(shared, 1, RULES)).toEqual(shared);
    expect(redoShared(shared, 1, RULES)).toEqual(shared);
  });

  it('are refused if something else took the place', () => {
    const certain = unwrap(confirmEdit(unwrap(confirmEdit(editAll(roomWith(), place, move), 1)), 2));
    const crowded = unwrap(receiveEdit(certain, lamp(0, 0), RULES));

    expect(undoShared(crowded, 3, RULES)).toEqual({ refusal: 'occupied' });
  });
});

describe('edits that have not been answered', () => {
  it('are visible right away, and stay the same once they are confirmed', () => {
    const edited = editAll(roomWith(), place, move);
    const confirmed = unwrap(confirmEdit(unwrap(confirmEdit(edited, 1)), 2));

    expect(confirmed.pending).toEqual([]);
    // The very same room, so that nothing is drawn again
    expect(confirmed.room).toBe(edited.room);
    expect(confirmed.confirmed).toBe(edited.room);
  });

  it('disappear when they are rejected, and cannot be undone any more', () => {
    const rejected = rejectEdit(editAll(roomWith(), place, lamp(5, 4)), 2, RULES);

    expect(rejected.room.items).toEqual([onFloor('sofa', 0, 0)]);
    expect(rejected.undo.map(({ number }) => number)).toEqual([1]);
  });

  it('take along whatever depended on them', () => {
    const rejected = rejectEdit(editAll(roomWith(), place, move), 1, RULES);

    expect(rejected.room.items).toEqual([]);
    expect(rejectEdit(rejected, 2, RULES).pending).toEqual([]);
  });

  it('go on top of what someone else does', () => {
    const received = unwrap(receiveEdit(editAll(roomWith(), place), lamp(5, 4), RULES));

    expect(received.confirmed.items).toEqual([onFloor('lamp', 5, 4)]);
    expect(received.room.items).toEqual([onFloor('lamp', 5, 4), onFloor('sofa', 0, 0)]);
  });

  it('give way to someone who was first', () => {
    const received = unwrap(receiveEdit(editAll(roomWith(), place), lamp(1, 0), RULES));

    expect(received.room.items).toEqual([onFloor('lamp', 1, 0)]);
    // The authority will not agree to it either, so something is wrong if it does
    expect(confirmEdit(received, 1)).toBeNull();
    expect(rejectEdit(received, 1, RULES).undo).toEqual([]);
  });

  it('survive a new copy of the room, unless it already has them', () => {
    const edited = editAll(roomWith(), place, move);
    const refreshed = refreshRoom(edited, roomWith(onFloor('sofa', 0, 0), onFloor('lamp', 5, 4)), 1, RULES);

    expect(refreshed.pending.map(({ number }) => number)).toEqual([2]);
    expect(refreshed.room.items).toEqual([onFloor('sofa', 3, 2, { rotation: 1 }), onFloor('lamp', 5, 4)]);
  });
});

describe('lastEditIn', () => {
  const edited = editAll(roomWith(onFloor('table', 2, 4)), place, move, lamp(5, 0));

  it('recognises edits by what they did, in any order', () => {
    const [first, second, third] = edited.pending.map(({ room }) => room!);

    expect(lastEditIn(edited, edited.confirmed)).toBe(0);
    expect(lastEditIn(edited, first!)).toBe(1);
    // As it comes back from the database
    expect(lastEditIn(edited, JSON.parse(JSON.stringify({ ...second!, items: second!.items.toReversed() })) as Room)).toBe(2);
    expect(lastEditIn(edited, third!)).toBe(3);
  });

  it('does not guess if someone else has changed the room', () => {
    const last = edited.pending.at(-1)!.room!;

    expect(lastEditIn(edited, { ...last, items: last.items.slice(1) })).toBe(0);
    expect(lastEditIn(edited, { ...last, finishes: { ...last.finishes, floor: { type: 'boards', variant: 'fancy' } } })).toBe(0);
  });
});

describe('getting out of step', () => {
  it('is noticed', () => {
    expect(receiveEdit(shareRoom(roomWith()), move, RULES)).toBeNull();
    expect(confirmEdit(shareRoom(roomWith()), 1)).toBeNull();
  });
});

describe('two players with one room', () => {
  /** A small and predictable source of random numbers, so that a failure can be repeated */
  const createRandom = (seed: number) => {
    let state = seed;

    return (below: number): number => {
      state = (state * 1103515245 + 12345) % 2147483648;

      return Math.floor((state / 2147483648) * below);
    };
  };

  it.each([1, 2, 3, 4, 5, 6, 7, 8])('always end up with the same one (%d)', (seed) => {
    const random = createRandom(seed);
    const start = roomWith(onFloor('sofa', 0, 0), onFloor('table', 2, 2));
    const players = [0, 1].map(() => ({
      shared: shareRoom(start),
      number: 0,
      outbox: [] as { number: number; command: Command }[],
      inbox: [] as ((shared: SharedRoom) => SharedRoom)[]
    }));
    let room = start;

    const randomCommand = (): Command => {
      const id = ['sofa', 'table', 'lamp-0', 'lamp-1'][random(4)]!;
      const spot = { x: random(6), y: random(5), rotation: random(4) as 0 | 1 | 2 | 3 };

      return [
        { type: 'move', id, to: spot },
        { type: 'place', item: { ...onFloor('lamp', spot.x, spot.y), id: `lamp-${random(2)}` } },
        { type: 'remove', id }
      ][random(3)] as Command;
    };

    /** The server handles one message, and tells both */
    const answer = (sender: number): void => {
      const message = players[sender]!.outbox.shift();

      if (!message) {
        return;
      }

      const { number, command } = message;
      const result = applyCommand(room, command, RULES);

      if (isRefused(result)) {
        players[sender]!.inbox.push((shared) => rejectEdit(shared, number, RULES));

        return;
      }

      room = result.room;
      players.forEach(({ inbox }, index) => inbox.push((shared) =>
        unwrap(index === sender ? confirmEdit(shared, number) : receiveEdit(shared, command, RULES))));
    };

    const step = (action: number, index: number): void => {
      const player = players[index]!;

      if (action === 0) {
        const number = ++player.number;
        const change = [editShared, undoShared, redoShared][random(3)]!;
        const result = change === editShared
          ? editShared(player.shared, number, randomCommand(), RULES)
          : (change as typeof undoShared)(player.shared, number, RULES);

        if (!isRefused(result) && result.pending.at(-1)?.number === number) {
          player.shared = result;
          player.outbox.push({ number, command: result.pending.at(-1)!.command });
        }
      } else if (action === 1) {
        answer(index);
      } else {
        player.shared = player.inbox.shift()?.(player.shared) ?? player.shared;
      }
    };

    for (let turn = 0; turn < 600; turn++) {
      step(random(3), random(2));
    }

    while (players.some(({ outbox, inbox }) => outbox.length || inbox.length)) {
      [1, 2].forEach((action) => [0, 1].forEach((index) => step(action, index)));
    }

    for (const { shared } of players) {
      expect(shared.pending).toEqual([]);
      expect(shared.room).toEqual(room);
    }
  });
});
