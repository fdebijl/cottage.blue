import {
  applyCommand,
  createMoth,
  directMoth,
  isRefused,
  OWNS_EVERYTHING,
  STARTER_ROOM,
  type Command,
  type Moth,
  type MothAction,
  type Room,
  type Tile,
  type Visitor
} from '@cottage/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Crowd, YOU } from './crowd.ts';
import { CATALOGUE, TestStage } from './test-stage.ts';

const avatar = { body: 'luna', palette: 'sage', hat: null, held: null };
const visitor = (id: string, tile: Tile, rest: Partial<Visitor> = {}): Visitor =>
  ({ id, name: id, avatar, role: 'guest', isAway: false, moth: createMoth(tile), ...rest });

let room: Room;
let shown: TestStage;
let crowd: Crowd;
let names: string[];

const pass = (seconds: number): void => {
  for (let time = 0; time < seconds; time += 0.05) {
    vi.advanceTimersByTime(50);
    crowd.advance();
  }
};

/** What the server makes of an action */
const answer = (moth: Moth, action: MothAction, others: Moth[] = []): Moth =>
  directMoth(moth, action, { room, catalogue: CATALOGUE, others })!;

const edit = (command: Command): void => {
  const result = applyCommand(room, command, { catalogue: CATALOGUE, inventory: OWNS_EVERYTHING });

  if (isRefused(result)) {
    throw new Error(result.refusal);
  }

  room = result.room;
};

const positionOf = (id: string) => shown.moths.get(id)!.position;

beforeEach(() => {
  vi.useFakeTimers();
  room = STARTER_ROOM;
  names = [];
  shown = new TestStage();
  crowd = new Crowd({
    stage: shown.stage,
    catalogue: CATALOGUE,
    room: () => room,
    onChange: (visitors) => {
      names = visitors.map(({ name }) => name);
    }
  });
  crowd.welcome('a1', [visitor('a1', { x: 4, y: 2 }), visitor('b2', { x: 6, y: 6 })]);
});

afterEach(() => {
  vi.useRealTimers();
});

describe('everyone else', () => {
  it('walks where the server sends them, without hearing about every step', () => {
    crowd.move('b2', answer(createMoth({ x: 6, y: 6 }), { type: 'walk', to: { x: 6, y: 3 } }), 1);
    pass(0.5);
    expect(shown.moths.get('b2')).toMatchObject({ isWalking: true, direction: 'ne' });
    pass(2);
    expect(shown.moths.get('b2')).toMatchObject({ isWalking: false, position: { x: 6.5, y: 3.5 } });
  });

  it('keeps moving while the tab is in the background', () => {
    crowd.move('b2', answer(createMoth({ x: 6, y: 6 }), { type: 'walk', to: { x: 6, y: 3 } }), 1);
    vi.advanceTimersByTime(60_000);
    crowd.advance();
    expect(positionOf('b2')).toEqual({ x: 6.5, y: 3.5 });
  });

  it('glides to where they should be instead of jumping', () => {
    const elsewhere = answer(createMoth({ x: 6, y: 5 }), { type: 'walk', to: { x: 6, y: 3 } });

    crowd.move('b2', elsewhere, 1);
    expect(positionOf('b2')).toEqual({ x: 6.5, y: 6.5 });
    pass(3);
    expect(positionOf('b2')).toEqual({ x: 6.5, y: 3.5 });
  });

  it('reaches out on arrival', () => {
    crowd.move('b2', answer(createMoth({ x: 6, y: 6 }), { type: 'touch', item: 'shelf' }), 1);
    expect(shown.interactions).toEqual([]);
    pass(6);
    expect(shown.interactions).toEqual(['b2']);
  });

  it('comes and goes', () => {
    crowd.arrive(visitor('c3', { x: 5, y: 0 }));
    expect(names).toEqual(['a1', 'b2', 'c3']);
    crowd.update('c3', { isAway: true });
    expect(shown.moths.get('c3')?.isAway).toBe(true);
    crowd.leave('c3');
    expect(names).toEqual(['a1', 'b2']);
    expect(shown.moths.has('c3')).toBe(false);
  });

  it('is only drawn again when they look different', () => {
    crowd.update('b2', { name: 'Ben', avatar: { ...avatar } });
    expect(shown.drawn).toEqual([YOU, 'b2']);
    crowd.update('b2', { avatar: { ...avatar, palette: 'rose' } });
    expect(shown.drawn).toEqual([YOU, 'b2', 'b2']);
  });
});

describe('your own moth', () => {
  const walk: MothAction = { type: 'walk', to: { x: 7, y: 2 } };

  it('leaves right away, and is not called back by the answer', () => {
    expect(crowd.direct(walk, 5)).toBe(true);
    pass(0.4);

    const ahead = positionOf(YOU).x;

    expect(ahead).toBeGreaterThan(5);
    // The server only starts now
    crowd.move('a1', answer(createMoth({ x: 4, y: 2 }), walk), 5);
    expect(positionOf(YOU).x).toBe(ahead);
    pass(3);
    expect(positionOf(YOU)).toEqual({ x: 7.5, y: 2.5 });
  });

  it('ignores answers to where it was going before', () => {
    crowd.direct(walk, 5);
    crowd.direct({ type: 'walk', to: { x: 4, y: 7 } }, 6);
    crowd.move('a1', answer(createMoth({ x: 4, y: 2 }), walk), 5);
    pass(5);
    expect(positionOf(YOU)).toEqual({ x: 4.5, y: 7.5 });
  });

  it('does as the server says if that is something else', () => {
    crowd.direct(walk, 5);
    crowd.move('a1', answer(createMoth({ x: 4, y: 2 }), walk, [createMoth({ x: 7, y: 2 })]), 5);
    pass(5);
    expect(positionOf(YOU)).not.toEqual({ x: 7.5, y: 2.5 });
  });

  it('walks around furniture that the server knows about first', () => {
    crowd.direct(walk, 5);
    edit({ type: 'place', item: { id: 'new', type: 'lamp', variant: 'cream', x: 6, y: 2, rotation: 0 } });
    crowd.move('a1', answer(createMoth({ x: 4, y: 2 }), walk), 5);

    let nearest = Infinity;

    for (let step = 0; step < 100; step++) {
      pass(0.05);
      nearest = Math.min(nearest, Math.hypot(positionOf(YOU).x - 6.5, positionOf(YOU).y - 2.5));
    }

    expect(nearest).toBeGreaterThan(0.6);
    expect(positionOf(YOU)).toEqual({ x: 7.5, y: 2.5 });
  });

  it('cannot go where the rules do not allow it', () => {
    expect(crowd.direct({ type: 'walk', to: { x: 0, y: 4 } }, 5)).toBe(false);
    expect(crowd.isWalking).toBe(false);
  });

  it('stays the same moth after coming in again', () => {
    crowd.welcome('z9', [visitor('z9', { x: 5, y: 0 }), visitor('c3', { x: 6, y: 6 })]);

    expect(shown.drawn).toEqual([YOU, 'b2', 'c3']);
    expect([...shown.moths.keys()]).toEqual([YOU, 'c3']);
    expect(positionOf(YOU)).toEqual({ x: 5.5, y: 0.5 });
    // Its answers count from the start again
    crowd.move('z9', createMoth({ x: 1, y: 7 }), 0);
    expect(positionOf(YOU)).toEqual({ x: 1.5, y: 7.5 });
  });
});
