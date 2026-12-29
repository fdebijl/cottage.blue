import { WARDROBE } from '@cottage/art';
import {
  confirmEdit,
  editShared,
  isRefused,
  LiveRoom,
  OWNS_EVERYTHING,
  receiveEdit,
  rejectEdit,
  shareRoom,
  STARTER_ROOM,
  type LiveAction,
  type LiveEvent,
  type Role,
  type SharedRoom,
  type Visitor
} from '@cottage/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Crowd, YOU } from './crowd.ts';
import { CATALOGUE, TestStage } from './test-stage.ts';

const rules = { catalogue: CATALOGUE, inventory: OWNS_EVERYTHING };
const avatar = { body: 'luna', palette: 'sage', hat: null, held: null };
const FRAME = 16;

/** A small and predictable source of random numbers, so that a failure can be repeated */
const createRandom = (seed: number) => {
  let state = seed;

  return (below: number): number => {
    state = (state * 1103515245 + 12345) % 2147483648;

    return Math.floor((state / 2147483648) * below);
  };
};

/** Delivers in order, but never quite on time */
class SlowLine {
  readonly #random: (below: number) => number;
  readonly #waiting: { at: number; deliver: () => void }[] = [];

  constructor(random: (below: number) => number) {
    this.#random = random;
  }

  send(deliver: () => void): void {
    const at = performance.now() + 60 + this.#random(120);

    this.#waiting.push({ at: Math.max(at, this.#waiting.at(-1)?.at ?? 0), deliver });
  }

  tick(): void {
    while (this.#waiting[0] && this.#waiting[0].at <= performance.now()) {
      this.#waiting.shift()!.deliver();
    }
  }
}

/** Everything that a browser does with a connection, without the browser */
class Browser {
  readonly id: string;
  readonly shown = new TestStage();
  readonly up: SlowLine;
  readonly down: SlowLine;
  readonly crowd: Crowd;
  readonly #live: LiveRoom;
  shared: SharedRoom = shareRoom(STARTER_ROOM);
  visitors: readonly Visitor[] = [];
  #number = 0;

  constructor(id: string, live: LiveRoom, random: (below: number) => number) {
    this.id = id;
    this.#live = live;
    this.up = new SlowLine(random);
    this.down = new SlowLine(random);
    this.crowd = new Crowd({
      stage: this.shown.stage,
      catalogue: CATALOGUE,
      room: () => this.shared.room,
      onChange: (visitors) => {
        this.visitors = visitors;
      }
    });
  }

  act(action: LiveAction): void {
    const number = ++this.#number;

    if (action.type === 'edit') {
      const result = editShared(this.shared, number, action.command, rules);

      if (isRefused(result)) {
        return;
      }

      this.shared = result;
    } else if ((action.type === 'walk' || action.type === 'sit') && !this.crowd.direct(action, number)) {
      return;
    }

    this.up.send(() => this.#live.act(this.id, { number, action }));
  }

  hear(event: LiveEvent): void {
    switch (event.type) {
      case 'welcome':
        this.shared = shareRoom(event.room);
        this.crowd.welcome(event.you, event.visitors);
        break;
      case 'arrived':
        this.crowd.arrive(event.visitor);
        break;
      case 'moved':
        this.crowd.move(event.id, event.moth, event.answered);
        break;
      case 'edited':
        this.shared = (event.by === this.id
          ? confirmEdit(this.shared, event.number)
          : receiveEdit(this.shared, event.command, rules))!;
        expect(this.shared).not.toBeNull();
        break;
      case 'refused':
        this.shared = rejectEdit(this.shared, event.number, rules);
        break;
    }
  }
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('a slow connection', () => {
  const play = (seed: number, isDecorating: boolean) => {
    const random = createRandom(seed);
    const browsers = new Map<string, Browser>();
    const live = new LiveRoom({
      room: STARTER_ROOM,
      visitorLimit: 10,
      rules,
      wardrobe: WARDROBE,
      now: () => performance.now(),
      tell: (event, to) => browsers.forEach((browser, id) =>
        (to === undefined || to === id) && browser.down.send(() => browser.hear(structuredClone(event)))),
      onChange: () => undefined
    });

    for (const [id, role] of [['ann', 'owner'], ['ben', 'guest'], ['cas', 'guest']] as [string, Role][]) {
      browsers.set(id, new Browser(id, live, random));
      live.join(id, role, { name: id, avatar });
    }

    let longestStep = 0;
    const before = new Map<string, { x: number; y: number; isSeated: boolean }>();

    const frame = (): void => {
      vi.advanceTimersByTime(FRAME);
      browsers.forEach((browser, id) => {
        browser.up.tick();
        browser.down.tick();
        browser.crowd.advance();

        browser.shown.moths.forEach(({ position: { x, y }, seat }, moth) => {
          const key = `${id} sees ${moth}`;
          const last = before.get(key);

          // Hopping on and off a seat is meant to be a jump
          if (last && !last.isSeated && !seat) {
            longestStep = Math.max(longestStep, Math.hypot(x - last.x, y - last.y));
          }

          before.set(key, { x, y, isSeated: seat !== null });
        });
      });
    };

    for (let turn = 0; turn < 60; turn++) {
      const browser = [...browsers.values()][random(3)]!;
      const to = { x: random(8), y: random(8) };

      if (isDecorating && browser.id === 'ann' && random(2)) {
        browser.act({ type: 'edit', command: { type: 'move', id: ['sofa', 'table', 'shelf'][random(3)]!, to: { ...to, rotation: random(4) as 0 | 1 | 2 | 3 } } });
      } else {
        browser.act(random(4) ? { type: 'walk', to } : { type: 'sit', seat: { item: 'sofa', index: random(2) } });
      }

      for (let count = random(60); count > 0; count--) {
        frame();
      }
    }

    for (let count = 0; count < 700; count++) {
      frame();
    }

    return { browsers, live, longestStep };
  };

  it.each([1, 2, 3, 4, 5, 6])('ends with everyone in the same place (%d)', (seed) => {
    const { browsers, live } = play(seed, true);
    const places = [...browsers].map(([id, { shown, shared }]) => {
      expect(shared.room).toEqual(live.room);

      // Everyone knows their own moth by another name
      return [...shown.moths]
        .map(([moth, { position, seat }]) => [moth === YOU ? id : moth, seat ?? position])
        .toSorted(([a], [b]) => String(a).localeCompare(String(b)));
    });

    expect(places[1]).toEqual(places[0]);
    expect(places[2]).toEqual(places[0]);
  });

  it.each([1, 2, 3, 4, 5, 6])('makes nobody jump (%d)', (seed) => {
    // A moth walks 0.04 tiles in a frame, and may hurry a little to catch up
    expect(play(seed, false).longestStep).toBeLessThan(0.25);
  });
});
