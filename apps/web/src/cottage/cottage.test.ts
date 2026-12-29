import { WARDROBE } from '@cottage/art';
import { findItem, LiveRoom, OWNS_EVERYTHING, STARTER_ROOM, type Command, type LiveEvent, type NumberedAction, type Room } from '@cottage/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Cottage } from './cottage.ts';
import type { LinkEvents } from './link.ts';
import type { Destination } from './online.ts';
import { CATALOGUE, TestStage } from './test-stage.ts';

vi.mock('@cottage/render', () => ({ Stage: { create: () => Promise.resolve(shown.stage) } }));
vi.mock('./assets.ts', () => ({ assets: {} }));
vi.mock('./online.ts', () => ({
  OnlineLink: class {
    readonly destination: Destination;
    readonly events: LinkEvents;
    isClosed = false;

    constructor(destination: Destination, _: unknown, events: LinkEvents) {
      this.destination = destination;
      this.events = events;
      links.push(this);
      events.onStatus('connecting');
    }

    send(action: NumberedAction): void {
      outbox.push(action);
    }

    close(): void {
      this.isClosed = true;
    }
  }
}));

type FakeLink = { destination: Destination; events: LinkEvents; isClosed: boolean };

const KEY = 'cottage.blue';
const move: Command = { type: 'move', id: 'sofa', to: { x: 5, y: 5, rotation: 3 } };
const place: Command = { type: 'place', item: { id: 'new', type: 'lamp', variant: 'cream', x: 6, y: 6, rotation: 0 } };

let shown: TestStage;
let links: FakeLink[];
/** What the browser has sent, but the server has yet to read */
let outbox: NumberedAction[];
let server: LiveRoom;
let session: string;
let storage: Map<string, string>;

const say = (event: LiveEvent): void => links.at(-1)!.events.onEvent(event);

const startServer = (room: Room): void => {
  server = new LiveRoom({
    room,
    visitorLimit: 10,
    rules: { catalogue: CATALOGUE, inventory: OWNS_EVERYTHING },
    wardrobe: WARDROBE,
    now: () => performance.now(),
    // As if it came over a network
    tell: (event, to) => (to === undefined || to === session) && answers.push(structuredClone(event)),
    onChange: () => undefined
  });
};

/** What the server has sent, but the browser has yet to hear */
let answers: LiveEvent[];

const deliver = (): void => {
  while (outbox.length || answers.length) {
    outbox.splice(0).forEach((action) => server.act(session, action));
    answers.splice(0).forEach(say);
  }
};

/** Comes in through the door */
const join = (name: string): void => {
  session = name;
  server.join(session, 'owner', { name: 'Moth', avatar: { body: 'luna', palette: 'sage', hat: null, held: 'mug' } });
  answers.splice(0).filter(({ type }) => type === 'welcome').forEach(say);
  links.at(-1)!.events.onStatus('online');
};

const interrupt = (): void => links.at(-1)!.events.onStatus('interrupted');

const resume = (): void => {
  server.resume(session);
  answers.splice(0).forEach(say);
  links.at(-1)!.events.onStatus('online');
};

const saved = (key = KEY): { home?: unknown; room?: Room } => JSON.parse(storage.get(key) ?? '{}') as never;
const chat = (cottage: Cottage): string[] => cottage.getState().messages.map(({ text }) => text);

const type = (cottage: Cottage, text: string): void => {
  cottage.setDraft(text);
  cottage.say();
};

const openHome = async (): Promise<Cottage> => {
  storage.set(KEY, JSON.stringify({ version: 1, room: STARTER_ROOM, home: { id: 'home', key: 'secret' } }));

  const cottage = await Cottage.create(null as unknown as HTMLElement);

  startServer(STARTER_ROOM);
  join('a1');

  return cottage;
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  shown = new TestStage();
  links = [];
  outbox = [];
  answers = [];
  storage = new Map();
  vi.stubGlobal('window', new EventTarget());
  vi.stubGlobal('location', new URL('https://cottage.example/'));
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => void storage.set(key, value)
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('playing alone', () => {
  it('needs no server, and saves every edit', async () => {
    const cottage = await Cottage.create(null as unknown as HTMLElement);

    expect(cottage.getState()).toMatchObject({ status: 'solo', role: 'owner', invitation: null });
    expect(cottage.run(place)).toBe(true);
    expect(findItem(saved().room!, 'new')).toBeDefined();
    cottage.undo();
    expect(findItem(cottage.getState().room, 'new')).toBeUndefined();
    expect(links).toEqual([]);
  });
});

describe('at home on the server', () => {
  it('comes in with the key, and has a link to share', async () => {
    const cottage = await openHome();

    expect(links[0]!.destination).toEqual({ id: 'home', key: 'secret' });
    expect(cottage.getState()).toMatchObject({ status: 'online', role: 'owner', invitation: 'https://cottage.example/visit/home' });
  });

  it('shows an edit right away, and keeps it once the server agrees', async () => {
    const cottage = await openHome();

    cottage.run(move);
    expect(findItem(cottage.getState().room, 'sofa')).toMatchObject({ x: 5, y: 5 });
    deliver();
    expect(findItem(server.room, 'sofa')).toMatchObject({ x: 5, y: 5 });
    expect(cottage.getState().canUndo).toBe(true);
  });

  it('sends an edit and a message again if they got lost, in the same order', async () => {
    const cottage = await openHome();

    cottage.run(place);
    type(cottage, 'Look at this');
    cottage.run(move);
    outbox = [];
    interrupt();
    expect(cottage.run({ type: 'remove', id: 'new' })).toBe(false);
    resume();
    deliver();

    expect(findItem(server.room, 'new')).toBeDefined();
    expect(findItem(server.room, 'sofa')).toMatchObject({ x: 5, y: 5 });
    expect(server.room).toEqual(cottage.getState().room);
    expect(chat(cottage)).toEqual(['Look at this']);
  });

  it('does not repeat what the server had already heard', async () => {
    const cottage = await openHome();

    cottage.run(place);
    type(cottage, 'Once');
    // It arrives, but the answer does not
    outbox.splice(0).forEach((action) => server.act(session, action));
    answers = [];
    interrupt();
    resume();
    deliver();

    expect(chat(cottage)).toEqual(['Once']);
    expect(cottage.getState()).toMatchObject({ canUndo: true, notice: null });
    type(cottage, 'Twice');
    deliver();
    expect(chat(cottage)).toEqual(['Once', 'Twice']);
  });

  it('recognises its own edits after a restart of the server, and can still undo them', async () => {
    const cottage = await openHome();

    cottage.run(place);
    cottage.run(move);
    outbox.splice(0).forEach((action) => server.act(session, action));
    answers = [];
    interrupt();
    startServer(server.room);
    join('z9');

    expect(outbox).toEqual([]);
    deliver();
    expect(cottage.getState().notice).toBeNull();
    cottage.undo();
    cottage.undo();
    deliver();
    expect(findItem(server.room, 'new')).toBeUndefined();
    expect(findItem(server.room, 'sofa')).toMatchObject({ x: 0, y: 4 });
  });

  it('brings along edits that a restarted server has never seen', async () => {
    const cottage = await openHome();

    cottage.run(place);
    outbox = [];
    interrupt();
    startServer(STARTER_ROOM);
    join('z9');
    deliver();

    expect(findItem(server.room, 'new')).toBeDefined();
    expect(cottage.getState().notice).toBeNull();
  });

  it('keeps the chat after coming in again', async () => {
    const cottage = await openHome();

    type(cottage, 'Before');
    deliver();
    interrupt();
    startServer(STARTER_ROOM);
    join('z9');
    type(cottage, 'After');
    deliver();

    expect(chat(cottage)).toEqual(['Before', 'After']);
    expect(new Set(cottage.getState().messages.map(({ number }) => number)).size).toBe(2);
  });

  it('gives back a message that was refused', async () => {
    const cottage = await openHome();

    ['1', '2', '3', '4', '5', '6', '7'].forEach((text) => type(cottage, text));
    deliver();

    expect(chat(cottage)).toEqual(['1', '2', '3', '4', '5', '6']);
    expect(cottage.getState()).toMatchObject({ draft: '7', notice: { text: expect.stringContaining('Slow down') as unknown } });
  });

  it('lets the owner choose how many visitors can come in', async () => {
    const cottage = await openHome();

    expect(cottage.getState().visitorLimit).toBe(10);
    cottage.setVisitorLimit(4);
    expect(cottage.getState().visitorLimit).toBe(4);
    deliver();
    interrupt();
    cottage.setVisitorLimit(5);
    expect(cottage.getState()).toMatchObject({ visitorLimit: 4, notice: { text: expect.stringContaining('not connected') as unknown } });
    resume();
    expect(cottage.getState().visitorLimit).toBe(4);
  });

  it('keeps what the player types while there is no connection', async () => {
    const cottage = await openHome();

    interrupt();
    type(cottage, 'Hello?');

    expect(cottage.getState().draft).toBe('Hello?');
  });
});

describe('a cottage that is gone', () => {
  it('continues in this browser, and keeps the key in case it comes back', async () => {
    const cottage = await openHome();

    cottage.run(place);
    links.at(-1)!.events.onStatus('missing');

    expect(cottage.getState()).toMatchObject({ status: 'solo', invitation: null });
    expect(findItem(cottage.getState().room, 'new')).toBeDefined();
    expect(saved().home).toBeNull();
    expect(saved(`${KEY}/set-aside`).home).toEqual({ id: 'home', key: 'secret' });
    expect(cottage.run(move)).toBe(true);
  });

  it('does not take away the new one that another tab has found', async () => {
    const cottage = await openHome();
    const home = { id: 'new-home', key: 'other' };

    storage.set(KEY, JSON.stringify({ ...saved(), home }));
    links.at(-1)!.events.onStatus('missing');

    expect(saved().home).toEqual(home);
    expect(links.at(-1)!.destination).toEqual(home);
    expect(cottage.getState().status).toBe('connecting');
  });
});

describe('visiting', () => {
  it('brings no key, and leaves the own room of the guest alone', async () => {
    vi.stubGlobal('location', new URL('https://cottage.example/visit/elsewhere'));
    storage.set(KEY, JSON.stringify({ version: 1, room: STARTER_ROOM, home: { id: 'home', key: 'secret' } }));

    const cottage = await Cottage.create(null as unknown as HTMLElement);

    expect(links[0]!.destination).toEqual({ id: 'elsewhere' });
    session = 'g1';
    startServer({ ...STARTER_ROOM, items: STARTER_ROOM.items.slice(0, 3) });
    server.join('g1', 'guest', { name: 'Moth', avatar: { body: 'luna', palette: 'sage', hat: null, held: null } });
    answers.splice(0).forEach(say);
    links[0]!.events.onStatus('online');

    expect(cottage.getState()).toMatchObject({ role: 'guest', isVisiting: true, room: { items: { length: 3 } } });
    cottage.setMode('decorate');
    expect(cottage.getState().mode).toBe('visit');
    cottage.setName('Ben');
    expect(saved().room).toEqual(STARTER_ROOM);
  });
});
