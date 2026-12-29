import type { AddressInfo } from 'node:net';

import { matchMaker, type Server } from '@colyseus/core';
import { Client, type Room as Connection } from '@colyseus/sdk';
import {
  findItem,
  PROTOCOL,
  STARTER_ROOM,
  type Command,
  type FloorItem,
  type LiveAction,
  type LiveEvent,
  type Room
} from '@cottage/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createServer } from './server.ts';
import type { Deed } from './cottages.ts';
import { TestStore } from './test-store.ts';

const avatar = { body: 'luna', palette: 'sage', hat: null, held: null };
const move: Command = { type: 'move', id: 'sofa', to: { x: 5, y: 5, rotation: 3 } };

let store: TestStore;
let server: Server;
let port: number;
let home: Deed;

const start = async (): Promise<void> => {
  server = createServer(store, { stopsOnSignal: false });
  await server.listen(0);
  port = (server.transport.server!.address() as AddressInfo).port;
};

const post = (path: string, body: unknown): Promise<Response> => fetch(`http://localhost:${port}/api${path}`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body)
});

const requestVisit = (id: string, options: object = {}): Promise<Response> =>
  post(`/cottages/${id}/visits`, { protocol: PROTOCOL, name: 'Moth', avatar, ...options });

/** A browser, without the browser */
class Player {
  readonly connection: Connection;
  readonly events: LiveEvent[] = [];
  #number = 0;

  constructor(connection: Connection) {
    this.connection = connection;
    connection.reconnection.minUptime = 0;
    connection.onMessage('event', (event: LiveEvent) => this.events.push(event));
  }

  act(action: LiveAction): void {
    this.connection.send('act', { number: ++this.#number, action });
  }

  /** Waits for an event of a type, and forgets everything up to and including it */
  async hear<T extends LiveEvent['type']>(type: T): Promise<Extract<LiveEvent, { type: T }>> {
    await vi.waitFor(() => expect(this.events.map((event) => event.type)).toContain(type), { timeout: 4000, interval: 10 });

    return this.events.splice(0, this.events.findIndex((event) => event.type === type) + 1).at(-1) as Extract<LiveEvent, { type: T }>;
  }

  /** The code with which the server closes the connection */
  closed(): Promise<number> {
    return new Promise((resolve) => this.connection.onLeave((code) => resolve(code)));
  }

  /** The other end of the connection, because a test cannot pull out the cable at this one */
  get #socket(): { terminate: () => void; close: (code: number) => void } {
    const { roomId, sessionId } = this.connection;

    return matchMaker.getLocalRoomById(roomId).clients.getById(sessionId)!.ref as never;
  }

  /** What happens in a tunnel */
  loseConnection(): void {
    this.#socket.terminate();
  }

  /** Both ends agree on the code, so the server sees what it gets from a browser */
  closeTab(): void {
    this.connection.reconnection.enabled = false;
    this.#socket.close(1001);
  }
}

const visit = async (options: object = {}): Promise<Player> => {
  const response = await requestVisit(home.id, options);

  expect(response.status).toBe(200);

  const client = new Client(`http://localhost:${port}/api`);

  return new Player(await client.consumeSeatReservation(await response.json() as Parameters<Client['consumeSeatReservation']>[0]));
};

const spotOfSofa = (room: Room): Partial<FloorItem> => {
  const { x, y } = findItem(room, 'sofa') as FloorItem;

  return { x, y };
};

const storedRoom = (): Room => store.rows.get(home.id)!.room as Room;

beforeEach(async () => {
  for (const method of ['error', 'warn', 'info'] as const) {
    vi.spyOn(console, method).mockImplementation(() => undefined);
  }

  store = new TestStore();
  await start();
  home = await (await post('/cottages', { room: STARTER_ROOM })).json() as Deed;
});

afterEach(async () => {
  await server.gracefullyShutdown(false);
  vi.restoreAllMocks();
});

describe('a cottage', () => {
  it('is shared by two browsers, and only its owner can change it', async () => {
    const owner = await visit({ key: home.key, name: 'Ann' });
    const guest = await visit({ name: 'Ben' });

    expect((await owner.hear('welcome')).visitors).toMatchObject([{ name: 'Ann', role: 'owner' }]);
    expect((await guest.hear('welcome')).visitors).toMatchObject([{ name: 'Ann' }, { name: 'Ben', role: 'guest' }]);

    guest.act({ type: 'edit', command: move });
    expect(await guest.hear('refused')).toMatchObject({ number: 1, reason: 'not-owner' });

    owner.act({ type: 'edit', command: move });
    expect(await guest.hear('edited')).toMatchObject({ by: owner.connection.sessionId, command: move });
    expect(await owner.hear('edited')).toMatchObject({ number: 1 });

    guest.act({ type: 'say', text: 'Nice sofa' });
    expect((await owner.hear('said')).message).toMatchObject({ name: 'Ben', text: 'Nice sofa' });
  });

  it('has one room, however many come in at the same time', async () => {
    const players = await Promise.all([1, 2, 3, 4].map(() => visit()));
    const welcomes = await Promise.all(players.map((player) => player.hear('welcome')));

    expect(new Set(players.map(({ connection }) => connection.roomId)).size).toBe(1);
    expect(Math.max(...welcomes.map(({ visitors }) => visitors.length))).toBe(4);
  });

  it('does not take someone at their word', async () => {
    const guest = await visit({ key: 'guess', role: 'owner', cottages: null, cottage: 'other' });

    expect((await guest.hear('welcome')).visitors).toMatchObject([{ role: 'guest' }]);
  });

  it('turns away who cannot come in', async () => {
    expect((await requestVisit('nowhere')).status).toBe(404);
    expect((await requestVisit(home.id, { protocol: PROTOCOL - 1 })).status).toBe(426);
    expect((await requestVisit(home.id, { avatar: { ...avatar, hat: 'crown' } })).status).toBe(400);

  });

  it('is full when its owner says so, but never for the owner', async () => {
    const owner = await visit({ key: home.key });

    owner.act({ type: 'limit', visitors: 2 });
    await owner.hear('limited');
    await vi.waitFor(() => expect(store.rows.get(home.id)!.visitorLimit).toBe(2), { timeout: 3000 });

    const guest = await visit();

    expect((await requestVisit(home.id)).status).toBe(409);
    await (await visit({ key: home.key })).hear('welcome');

    guest.act({ type: 'limit', visitors: 20 });
    expect(await guest.hear('refused')).toMatchObject({ reason: 'not-owner' });
  });

  it('lets in ten visitors unless its owner says otherwise', async () => {
    await Promise.all(Array.from({ length: 10 }, () => visit()));

    expect((await requestVisit(home.id)).status).toBe(409);
  });

  it('shows the door to someone who sends nonsense, and nobody else', async () => {
    const owner = await visit({ key: home.key });
    const guest = await visit();
    const closed = guest.closed();

    guest.connection.send('act', { number: 1, action: { type: 'edit', command: { type: 'batch', commands: 'all' } } });

    expect(await closed).toBe(4002);
    expect(await owner.hear('left')).toMatchObject({ id: guest.connection.sessionId });
    owner.act({ type: 'say', text: 'Still here' });
    await owner.hear('said');
  });
});

describe('losing the connection', () => {
  it('keeps the moth, and catches up afterwards', async () => {
    const owner = await visit({ key: home.key });
    const guest = await visit();
    const { sessionId } = guest.connection;

    await guest.hear('welcome');
    guest.loseConnection();
    expect(await owner.hear('away')).toEqual({ type: 'away', id: sessionId, isAway: true });
    owner.act({ type: 'edit', command: move });

    await owner.hear('edited');

    const again = await guest.hear('welcome');

    expect(again.you).toBe(sessionId);
    expect(again.visitors).toHaveLength(2);
    expect(spotOfSofa(again.room)).toEqual({ x: 5, y: 5 });
    expect(await owner.hear('away')).toEqual({ type: 'away', id: sessionId, isAway: false });

    guest.act({ type: 'say', text: 'I am back' });
    await owner.hear('said');
  });

  it('is not the same as closing the tab', async () => {
    const owner = await visit({ key: home.key });
    const guest = await visit();

    await guest.hear('welcome');
    guest.closeTab();
    expect((await owner.hear('left')).id).toBe(guest.connection.sessionId);
  });
});

describe('saving', () => {
  it('has the last edits ready for someone who comes back right away', async () => {
    store.delay = 200;

    const owner = await visit({ key: home.key });

    owner.act({ type: 'edit', command: move });
    await owner.hear('edited');
    await owner.connection.leave();

    expect(spotOfSofa((await (await visit()).hear('welcome')).room)).toEqual({ x: 5, y: 5 });
    expect(spotOfSofa(storedRoom())).toEqual({ x: 5, y: 5 });
  });

  it('survives a restart of the server', async () => {
    const owner = await visit({ key: home.key });
    const closed = owner.closed();

    owner.act({ type: 'edit', command: move });
    await owner.hear('edited');
    await server.gracefullyShutdown(false);
    expect(await closed).toBe(4001);
    expect(spotOfSofa(storedRoom())).toEqual({ x: 5, y: 5 });

    await start();
    expect(spotOfSofa((await (await visit({ key: home.key })).hear('welcome')).room)).toEqual({ x: 5, y: 5 });
  });

  it('does not wait for someone who was about to come in when it stops', async () => {
    const owner = await visit({ key: home.key });

    owner.act({ type: 'edit', command: move });
    await owner.hear('edited');
    matchMaker.getLocalRoomById(owner.connection.roomId).seatReservationTimeout = 1;
    // Gets a seat, but never sits down
    await requestVisit(home.id);

    const stopping = server.gracefullyShutdown(false);

    await vi.waitFor(() => expect(spotOfSofa(storedRoom())).toEqual({ x: 5, y: 5 }), { timeout: 500 });
    await stopping;
  });

  it('lets go of a cottage that is open on another server', async () => {
    const owner = await visit({ key: home.key });
    const closed = owner.closed();

    await owner.hear('welcome');
    await store.save(home.id, {
      room: { ...STARTER_ROOM, items: STARTER_ROOM.items.filter(({ id }) => id !== 'sofa') },
      visitorLimit: 10,
      revision: 0,
      writer: 'another server'
    });
    owner.act({ type: 'edit', command: move });

    expect(await closed).toBe(4011);
    expect(findItem((await (await visit()).hear('welcome')).room, 'sofa')).toBeUndefined();
  });
});

describe('the chat', () => {
  const written = () => [...store.messages.values()].map(({ cottageId, role, name, text }) => ({ cottageId, role, name, text }));

  it('is written down once for each message, for admins', async () => {
    const owner = await visit({ key: home.key, name: 'Ann' });
    const guest = await visit({ name: 'Ben' });

    owner.act({ type: 'say', text: 'Welcome' });
    await guest.hear('said');
    guest.act({ type: 'say', text: 'Thanks' });
    await guest.hear('said');
    // Long before it would be saved by itself
    await server.gracefullyShutdown(false);

    expect(written()).toEqual([
      { cottageId: home.id, role: 'owner', name: 'Ann', text: 'Welcome' },
      { cottageId: home.id, role: 'guest', name: 'Ben', text: 'Thanks' }
    ]);
    expect(store.isClosed).toBe(true);
  });

  it('stays out of reach for whoever comes in later', async () => {
    const owner = await visit({ key: home.key });

    owner.act({ type: 'say', text: 'Between us' });
    await owner.hear('said');

    expect((await (await visit()).hear('welcome')).messages).toEqual([]);
  });
});

describe('the API', () => {
  it('does not let other websites in', async () => {
    const response = await fetch(`http://localhost:${port}/api/health`, { headers: { Origin: 'https://elsewhere.example' } });

    expect(response.status).toBe(200);
    expect(response.headers.get('Access-Control-Allow-Origin')).toBeNull();
    expect(response.headers.get('Access-Control-Allow-Credentials')).toBeNull();
  });

  it('has no other way into a room', async () => {
    const seats = await Promise.all(['create', 'joinOrCreate', 'join'].map((method) =>
      fetch(`http://localhost:${port}/matchmake/${method}/cottage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cottage: home.id, role: 'owner' })
      })));

    expect(seats.every(({ ok }) => !ok)).toBe(true);
  });

  it('only builds a cottage around a room', async () => {
    expect((await post('/cottages', {})).status).toBe(400);
    expect((await post('/cottages', { room: { size: { width: 1e6, depth: 1e6 }, items: [] } })).status).toBe(400);
  });
});
