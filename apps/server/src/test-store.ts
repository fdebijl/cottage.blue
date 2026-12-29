import type { NewCottage, SavedCottage, StoredCottage, StoredMessage } from '@cottage/db';

import type { Store } from './store.ts';

/** Keeps everything in memory, and can be made to fail or to take its time */
export class TestStore implements Store {
  readonly rows = new Map<string, StoredCottage & { writer: string | null }>();
  readonly messages = new Map<string, StoredMessage>();
  isClosed = false;
  /** How many of the next saves fail */
  failures = 0;
  /** Whether a save that fails has worked after all, and only the answer got lost */
  losesAnswers = false;
  /** In milliseconds */
  delay = 0;

  async create(cottage: NewCottage): Promise<void> {
    this.rows.set(cottage.id, structuredClone({ ...cottage, visitorLimit: 10, revision: 0, writer: null }));
  }

  async find(id: string): Promise<StoredCottage | undefined> {
    return structuredClone(this.rows.get(id));
  }

  save(id: string, { room, visitorLimit, revision, writer }: SavedCottage): Promise<number | null> {
    return this.#answer(() => {
      const row = this.rows.get(id);

      if (!row || (row.revision !== revision && row.writer !== writer)) {
        return null;
      }

      this.rows.set(id, structuredClone({ ...row, room, visitorLimit, writer, revision: row.revision + 1 }));

      return row.revision + 1;
    });
  }

  saveMessages(messages: readonly StoredMessage[]): Promise<void> {
    return this.#answer(() => messages.forEach((message) => this.messages.set(message.id, message)));
  }

  async deleteMessagesBefore(time: Date): Promise<void> {
    this.messages.forEach(({ saidAt }, id) => saidAt < time && this.messages.delete(id));
  }

  async close(): Promise<void> {
    this.isClosed = true;
  }

  async #answer<T>(change: () => T): Promise<T> {
    await new Promise((resolve) => setTimeout(resolve, this.delay));

    if (this.isClosed) {
      throw new Error('The database is closed');
    }

    if (this.failures === 0) {
      return change();
    }

    this.failures--;

    if (this.losesAnswers) {
      change();
    }

    throw new Error('The database is down');
  }
}
