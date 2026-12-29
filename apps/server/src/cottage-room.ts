import { CloseCode, Room, type Client } from '@colyseus/core';
import { WARDROBE } from '@cottage/art';
import { LiveRoom, readAction, type Introduction, type Role } from '@cottage/core';

import { ChatLog, type ChatStore } from './chat-log.ts';
import type { Cottages } from './cottages.ts';
import { RULES } from './rules.ts';

/** What the server has found out about a visitor before letting them in. None of it comes straight from a browser. */
export interface Visit extends Introduction {
  cottage: string;
  role: Role;
}

/** Colyseus puts together what a visitor brings, and what the server passes to every room */
export interface Opening extends Pick<Visit, 'cottage'> {
  cottages: Cottages;
  store: ChatStore;
}

/** Long enough to switch from Wi-Fi to mobile data */
const RECONNECT_SECONDS = 30;

/** How a connection ends if nobody meant it to. A browser says GOING_AWAY when its tab is closed, so that is not one. */
const LOST_CONNECTION: readonly number[] = [
  CloseCode.NO_STATUS_RECEIVED,
  CloseCode.ABNORMAL_CLOSURE,
  CloseCode.MAY_TRY_RECONNECT
];

/** The room is open on another server, so visitors have to come in again. Colyseus leaves the codes from 4011 to us. */
export const CLOSED_ELSEWHERE = 4011;

/** Connects the browsers in one cottage to its live room, which decides about everything */
export class CottageRoom extends Room<{ metadata: Pick<Visit, 'cottage'> }> {
  // Nothing is synchronized by Colyseus itself, but this interval also keeps the clock for the limit below
  override patchRate = 250;
  // The server only stops once every seat is taken or given up, and Docker does not wait longer than 10 seconds
  override seatReservationTimeout = 5;
  // Holding down a key sends about 30 actions per second
  override maxMessagesPerSecond = 60;

  override messages = {
    act: (client: Client, message: unknown): void => this.#act(client, message)
  };

  #live!: LiveRoom;
  /** Saves everything that is left, once everyone has gone. Does nothing if the cottage could not be opened. */
  #close: () => Promise<unknown> = () => Promise.resolve();

  override async onCreate({ cottage, cottages, store }: Opening): Promise<void> {
    const draft = await cottages.open(cottage, () => void this.disconnect(CLOSED_ELSEWHERE));
    const chat = new ChatLog(cottage, store);

    this.#close = () => Promise.all([cottages.close(draft), chat.close()]);
    this.#live = new LiveRoom({
      ...draft.content,
      rules: RULES,
      wardrobe: WARDROBE,
      now: () => performance.now(),
      tell: (event, to) => {
        if (event.type === 'said') {
          chat.add(event.message, this.#live.roleOf(event.message.by));
        }

        if (to === undefined) {
          this.broadcast('event', event);
        } else {
          this.clients.getById(to)?.send('event', event);
        }
      },
      onChange: (content) => draft.change(content)
    });
  }

  override onJoin({ sessionId }: Client, { role, name, avatar }: Visit): void {
    this.#live.join(sessionId, role, { name, avatar });
  }

  override onDrop(client: Client, code?: number): void {
    if (code !== undefined && LOST_CONNECTION.includes(code)) {
      this.#live.drop(client.sessionId);
      // Leaving is taken care of below, whether they return in time or not
      this.allowReconnection(client, RECONNECT_SECONDS).catch(() => undefined);
    }
  }

  override onReconnect({ sessionId }: Client): void {
    this.#live.resume(sessionId);
  }

  override onLeave({ sessionId }: Client): void {
    this.#live.leave(sessionId);
  }

  override onBeforeShutdown(): void {
    super.onBeforeShutdown();
    // Nobody can change anything from here on, and the room may have to wait for someone who was about to come in
    void this.#close();
  }

  override async onDispose(): Promise<void> {
    await this.#close();
  }

  #act(client: Client, message: unknown): void {
    const action = readAction(message);

    if (action) {
      this.#live.act(client.sessionId, action);
    } else {
      // The game never sends this, so whoever does is not playing it
      client.leave(CloseCode.WITH_ERROR);
    }
  }
}
