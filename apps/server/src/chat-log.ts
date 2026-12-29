import { randomUUID } from 'node:crypto';

import { MESSAGE_DAYS, type ChatMessage, type Role } from '@cottage/core';
import type { StoredMessage } from '@cottage/db';

import { Saver } from './saver.ts';

/** Where chat messages are kept, for admins only */
export interface ChatStore {
  /** Has to accept messages that it already has */
  saveMessages: (messages: readonly StoredMessage[]) => Promise<void>;
  deleteMessagesBefore: (time: Date) => Promise<void>;
}

const DAY = 24 * 60 * 60 * 1000;
const SWEEP_INTERVAL = 60 * 60 * 1000;

/** Writes down what is said in one cottage */
export class ChatLog {
  readonly #cottageId: string;
  readonly #saver: Saver;
  #unsaved: readonly StoredMessage[] = [];

  constructor(cottageId: string, store: ChatStore) {
    this.#cottageId = cottageId;
    this.#saver = new Saver(`the chat of cottage ${cottageId}`, async () => {
      const messages = this.#unsaved;

      if (messages.length) {
        await store.saveMessages(messages);
        this.#unsaved = this.#unsaved.slice(messages.length);
      }
    });
  }

  add({ by, name, text }: ChatMessage, role: Role): void {
    const message = { id: randomUUID(), cottageId: this.#cottageId, visitor: by, role, name, text, saidAt: new Date() };

    this.#unsaved = [...this.#unsaved, message];
    this.#saver.notify();
  }

  /** Saves what is left */
  close(): Promise<void> {
    return this.#saver.close();
  }
}

/** Deletes messages once they are old enough, now and every hour. Returns a function that stops it. */
export const sweepMessages = (store: ChatStore): (() => void) => {
  const sweep = (): void => {
    store.deleteMessagesBefore(new Date(Date.now() - MESSAGE_DAYS * DAY))
      .catch((error: unknown) => console.error('Could not delete old chat messages', error));
  };
  const timer = setInterval(sweep, SWEEP_INTERVAL);

  sweep();

  return () => clearInterval(timer);
};
