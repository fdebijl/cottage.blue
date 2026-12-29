import type { Client, Room as Connection } from '@colyseus/sdk';
import { PROTOCOL, type Introduction, type LiveEvent, type NumberedAction } from '@cottage/core';

import type { Link, LinkEvents, LinkStatus } from './link.ts';

type Seat = Parameters<Client['consumeSeatReservation']>[0];

/** What our server says if it does not let someone in. A proxy can use the same status codes for something else. */
const ANSWERS: Readonly<Record<string, LinkStatus>> = { 'no-cottage': 'missing', 'outdated': 'outdated', 'full': 'full' };

/** In milliseconds */
const FIRST_RETRY = 500;
const LONGEST_RETRY = 10_000;
/** A proxy can take much longer to notice that a server is gone */
const LONGEST_REQUEST = 8000;
const HEARTBEAT = 5000;
const LONGEST_SILENCE = 12_000;

/** Tells Colyseus that the connection was lost, instead of closed on purpose */
const LOST = 4010;

export interface Destination {
  id: string;
  /** Proves that this player is the owner */
  key?: string;
}

/**
 * A place in a cottage on the server. Comes back by itself after losing the connection, in two steps: Colyseus tries to
 * get the same moth back first, and if that takes too long, the player comes in through the door again.
 */
export class OnlineLink implements Link {
  readonly #destination: Destination;
  readonly #introduce: () => Introduction;
  readonly #events: LinkEvents;
  readonly #listeners = new AbortController();
  #connection: Connection | null = null;
  #isJoining = false;
  #hasBeenInside = false;
  #failures = 0;
  #retry: ReturnType<typeof setTimeout> | undefined;
  #heartbeat: ReturnType<typeof setInterval> | undefined;

  constructor(destination: Destination, introduce: () => Introduction, events: LinkEvents) {
    const { signal } = this.#listeners;

    this.#destination = destination;
    this.#introduce = introduce;
    this.#events = events;

    // Otherwise, the server would wait for someone who closed the tab
    window.addEventListener('pagehide', () => this.#leave(), { signal });
    window.addEventListener('pageshow', ({ persisted }) => persisted && this.#join(), { signal });
    // There is no need to wait for the next attempt if something has changed
    window.addEventListener('online', () => this.#hurry(), { signal });
    document.addEventListener('visibilitychange', () => document.hidden || this.#hurry(), { signal });

    this.#report('connecting');
    this.#join();
  }

  send(action: NumberedAction): void {
    if (this.#connection?.connection.isOpen && !this.#connection.reconnection.isReconnecting) {
      this.#connection.send('act', action);
    }
  }

  close(): void {
    this.#listeners.abort();
    this.#leave();
  }

  #leave(): void {
    const connection = this.#connection;

    clearTimeout(this.#retry);
    clearInterval(this.#heartbeat);
    this.#retry = undefined;
    this.#connection = null;
    connection?.leave().catch(console.error);
  }

  #join(): void {
    if (this.#isJoining || this.#connection || this.#listeners.signal.aborted) {
      return;
    }

    clearTimeout(this.#retry);
    this.#retry = undefined;
    this.#isJoining = true;
    this.#enter()
      .catch((error: unknown) => {
        console.warn('Could not get in', error);
        this.#report(this.#hasBeenInside ? 'interrupted' : 'connecting');
        this.#tryLater();
      })
      .finally(() => {
        this.#isJoining = false;
      });
  }

  async #enter(): Promise<void> {
    const { id, key } = this.#destination;
    const { signal } = this.#listeners;

    const [response, { Client }] = await Promise.all([
      fetch(`/api/cottages/${encodeURIComponent(id)}/visits`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ protocol: PROTOCOL, key, ...this.#introduce() }),
        signal: AbortSignal.any([signal, AbortSignal.timeout(LONGEST_REQUEST)])
      }),
      // Someone who plays alone never needs it
      import('@colyseus/sdk')
    ]);

    if (!response.ok) {
      const { error } = await response.json().catch(() => ({})) as { error?: string };
      const status = error === undefined ? undefined : ANSWERS[error];

      if (!status) {
        throw new Error(`The server answered with ${response.status}`);
      }

      this.#report(status);

      if (status === 'full') {
        this.#tryLater(LONGEST_RETRY);
      }

      return;
    }

    const connection = await new Client('/api').consumeSeatReservation(await response.json() as Seat);

    if (signal.aborted) {
      connection.leave().catch(console.error);

      return;
    }

    this.#connection = connection;
    this.#hasBeenInside = true;
    this.#failures = 0;
    this.#listen(connection);
  }

  #listen(connection: Connection): void {
    // Whatever was lost is sent again after the welcome, by someone who knows whether it still makes sense
    connection.reconnection.maxEnqueuedMessages = 0;
    // Coming in again would leave the first moth behind for a while
    connection.reconnection.minUptime = 0;

    connection.onMessage('event', (event: LiveEvent) => {
      if (this.#listeners.signal.aborted) {
        return;
      }

      this.#events.onEvent(event);

      // Not any earlier. Whatever got lost is sent again after the welcome, and nothing new may overtake it.
      if (event.type === 'welcome') {
        this.#report('online');
      }
    });
    connection.onDrop(() => this.#report('interrupted'));
    connection.onLeave(() => {
      if (connection === this.#connection) {
        this.#connection = null;
        clearInterval(this.#heartbeat);
        this.#report('interrupted');
        this.#tryLater();
      }
    });
    this.#watch(connection);
  }

  /** Notices a connection that has gone quiet, which a browser can take minutes to do */
  #watch(connection: Connection): void {
    let lastSign = performance.now();
    let lastCheck = lastSign;

    clearInterval(this.#heartbeat);
    this.#heartbeat = setInterval(() => {
      const now = performance.now();

      // The computer was asleep, or the tab was. Give the other side a chance to answer.
      if (now - lastCheck > HEARTBEAT * 2 || connection.reconnection.isReconnecting) {
        lastSign = now;
      }

      lastCheck = now;

      if (now - lastSign > LONGEST_SILENCE) {
        lastSign = now;
        connection.connection.close(LOST);
      } else {
        connection.ping(() => {
          lastSign = performance.now();
        });
      }
    }, HEARTBEAT);
  }

  #tryLater(delay = Math.min(LONGEST_RETRY, FIRST_RETRY * 2 ** this.#failures)): void {
    if (this.#listeners.signal.aborted) {
      return;
    }

    this.#failures++;
    // Not everyone at the same moment after a restart of the server
    this.#retry = setTimeout(() => this.#join(), delay * (0.75 + Math.random() / 2));
  }

  /** Another link may have taken over by the time that a request is answered */
  #report(status: LinkStatus): void {
    if (!this.#listeners.signal.aborted) {
      this.#events.onStatus(status);
    }
  }

  #hurry(): void {
    if (this.#retry !== undefined) {
      this.#join();
    }
  }
}
