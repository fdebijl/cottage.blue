import { STARTER_ROOM, type LiveEvent } from '@cottage/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { LinkStatus } from './link.ts';
import { OnlineLink } from './online.ts';

/** The parts of a Colyseus connection that the link uses */
class FakeConnection {
  readonly reconnection = { isReconnecting: false, maxEnqueuedMessages: 10, minUptime: 5000 };
  readonly connection = { isOpen: true, close: vi.fn() };
  readonly sent: unknown[] = [];
  readonly listeners: Record<string, (value?: unknown) => void> = {};
  hasLeft = false;

  onMessage(_: string, listener: (event: unknown) => void): void {
    this.listeners.event = listener;
  }

  onDrop(listener: () => void): void {
    this.listeners.drop = listener;
  }

  onLeave(listener: () => void): void {
    this.listeners.leave = listener;
  }

  send(_: string, action: unknown): void {
    this.sent.push(action);
  }

  ping(): void {
    // Nobody answers
  }

  leave(): Promise<number> {
    this.hasLeft = true;

    return Promise.resolve(4000);
  }
}

const connections: FakeConnection[] = [];

vi.mock('@colyseus/sdk', () => ({
  Client: class {
    consumeSeatReservation(): Promise<FakeConnection> {
      connections.push(new FakeConnection());

      return Promise.resolve(connections.at(-1)!);
    }
  }
}));

const welcome: LiveEvent = { type: 'welcome', you: 'a1', answered: 0, room: STARTER_ROOM, visitorLimit: 10, visitors: [], messages: [] };
const json = (status: number, body: unknown) => () => Promise.resolve(Response.json(body, { status }));
const page = (status: number) => () => Promise.resolve(new Response('<h1>404 page not found</h1>', { status }));

let statuses: LinkStatus[];
let events: LiveEvent[];
let request: ReturnType<typeof vi.fn>;
let link: OnlineLink | null;

const open = async (): Promise<OnlineLink> => {
  link = new OnlineLink({ id: 'home', key: 'secret' }, () => ({ name: 'Ann', avatar: { body: 'luna', palette: 'sage', hat: null, held: null } }), {
    onStatus: (status) => statuses.push(status),
    onEvent: (event) => events.push(event)
  });
  await vi.advanceTimersByTimeAsync(0);

  return link;
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  vi.stubGlobal('window', new EventTarget());
  vi.stubGlobal('document', Object.assign(new EventTarget(), { hidden: false }));
  request = vi.fn(json(200, {}));
  vi.stubGlobal('fetch', request);
  statuses = [];
  events = [];
  connections.length = 0;
});

afterEach(() => {
  link?.close();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('OnlineLink', () => {
  it('is only online once it has been welcomed, so that nothing overtakes what has to be sent again', async () => {
    await open();
    expect(statuses).toEqual(['connecting']);

    connections[0]!.listeners.event!(welcome);
    expect(statuses).toEqual(['connecting', 'online']);

    connections[0]!.listeners.drop!();
    expect(statuses.at(-1)).toBe('interrupted');
    connections[0]!.listeners.event!(welcome);
    expect(statuses.at(-1)).toBe('online');
    expect(events).toEqual([welcome, welcome]);
  });

  it('believes that a cottage is gone if our own server says so', async () => {
    request.mockImplementation(json(404, { error: 'no-cottage' }));
    await open();
    await vi.advanceTimersByTimeAsync(60_000);

    expect(statuses).toEqual(['connecting', 'missing']);
    expect(request).toHaveBeenCalledTimes(1);
  });

  it.each([page(404), page(426), page(502), json(404, {}), json(503, { error: 'restarting' }), () => Promise.reject(new TypeError('offline'))])(
    'keeps trying if anyone else says something like it',
    async (answer) => {
      request.mockImplementation(answer);
      await open();
      await vi.advanceTimersByTimeAsync(20_000);
      expect(new Set(statuses)).toEqual(new Set(['connecting']));
      expect(request.mock.calls.length).toBeGreaterThan(3);

      request.mockImplementation(json(200, {}));
      await vi.advanceTimersByTimeAsync(15_000);
      connections[0]!.listeners.event!(welcome);
      expect(statuses.at(-1)).toBe('online');
    }
  );

  it('does not wait forever for a proxy that waits for a server', async () => {
    // The real one does not listen to the fake clock
    vi.spyOn(AbortSignal, 'timeout').mockImplementation((delay) => {
      const controller = new AbortController();

      setTimeout(() => controller.abort(new DOMException('Too slow', 'TimeoutError')), delay);

      return controller.signal;
    });
    request.mockImplementation((_: string, { signal }: RequestInit) => new Promise((_resolve, reject) => {
      signal!.addEventListener('abort', () => reject(signal!.reason as Error));
    }));
    await open();
    await vi.advanceTimersByTimeAsync(20_000);

    expect(request.mock.calls.length).toBeGreaterThan(1);
  });

  it('waits for a place when it is full', async () => {
    request.mockImplementation(json(409, { error: 'full' }));
    await open();
    await vi.advanceTimersByTimeAsync(30_000);

    expect(new Set(statuses)).toEqual(new Set(['connecting', 'full']));
    expect(request.mock.calls.length).toBeGreaterThan(2);
  });

  it('comes in again after the connection is gone for good', async () => {
    await open();
    connections[0]!.listeners.event!(welcome);
    connections[0]!.listeners.leave!();
    expect(statuses.at(-1)).toBe('interrupted');
    await vi.advanceTimersByTimeAsync(2000);
    expect(connections).toHaveLength(2);
  });

  it('has nothing more to say once it is closed, whatever it was waiting for', async () => {
    let answer: (response: Response) => void = () => undefined;

    request.mockImplementation(() => new Promise((resolve) => {
      answer = resolve;
    }));
    (await open()).close();
    answer(Response.json({ error: 'no-cottage' }, { status: 404 }));
    await vi.advanceTimersByTimeAsync(60_000);

    expect(statuses).toEqual(['connecting']);
    expect(request).toHaveBeenCalledTimes(1);
  });

  it('leaves right away if it was closed while it came in', async () => {
    let answer: (response: Response) => void = () => undefined;

    request.mockImplementation(() => new Promise((resolve) => {
      answer = resolve;
    }));
    (await open()).close();
    answer(Response.json({}));
    await vi.advanceTimersByTimeAsync(0);

    expect(connections.map(({ hasLeft }) => hasLeft)).toEqual([true]);
  });

  it('leaves when the tab closes, and comes back with it', async () => {
    await open();
    window.dispatchEvent(new Event('pagehide'));
    expect(connections[0]!.hasLeft).toBe(true);
    window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true }));
    await vi.advanceTimersByTimeAsync(0);
    expect(connections).toHaveLength(2);
  });

  it('gives up on a connection that has gone quiet', async () => {
    await open();
    connections[0]!.listeners.event!(welcome);
    await vi.advanceTimersByTimeAsync(20_000);

    expect(connections[0]!.connection.close).toHaveBeenCalledWith(4010);
  });
});
