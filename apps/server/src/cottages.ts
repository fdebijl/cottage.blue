import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

import { restoreRoom, STARTER_ROOM, type Role } from '@cottage/core';
import type { NewCottage, SavedCottage, StoredCottage } from '@cottage/db';

import { Draft } from './draft.ts';
import { RULES } from './rules.ts';

/** Where cottages are kept */
export interface CottageStore {
  create: (cottage: NewCottage) => Promise<void>;
  find: (id: string) => Promise<StoredCottage | undefined>;
  /** Returns the new revision, or null if someone else has saved the cottage since the one that the writer knows */
  save: (id: string, saved: SavedCottage) => Promise<number | null>;
}

/** What a browser needs to come back as the owner */
export interface Deed {
  id: string;
  key: string;
}

/** What there is to know about someone at the door */
export interface Admission {
  role: Role;
  /** How many visitors the owner lets in at once */
  visitorLimit: number;
}

const hash = (key: string): Buffer => createHash('sha256').update(key).digest();

/** Every cottage, and who may do what there */
export class Cottages {
  readonly #store: CottageStore;
  /** Rooms that are still being saved after everyone has left */
  readonly #closing = new Map<string, Promise<void>>();

  constructor(store: CottageStore) {
    this.#store = store;
  }

  /** Builds a cottage around a room that someone has decorated already. Returns null if there is no room in it. */
  async create(room: unknown): Promise<Deed | null> {
    const restored = restoreRoom(room, STARTER_ROOM.finishes, RULES);

    if (!restored) {
      return null;
    }

    // Whoever knows the ID can come in, so it has to be impossible to guess
    const id = randomBytes(12).toString('base64url');
    const key = randomBytes(32).toString('base64url');

    await this.#store.create({ id, ownerKeyHash: hash(key).toString('hex'), room: restored.room });

    return { id, key };
  }

  /** Finds out who someone is by the key they bring. Returns null if there is no such cottage. */
  async greet(id: string, key: unknown): Promise<Admission | null> {
    const cottage = await this.#store.find(id);

    if (!cottage) {
      return null;
    }

    const isOwner = typeof key === 'string' && timingSafeEqual(hash(key), Buffer.from(cottage.ownerKeyHash, 'hex'));

    return { role: isOwner ? 'owner' : 'guest', visitorLimit: cottage.visitorLimit };
  }

  /** Opens the room to work on it. Close it when everyone has left. */
  async open(id: string, onLost: () => void): Promise<Draft> {
    // Someone may come back right after leaving, while their last edits are still on their way
    while (this.#closing.has(id)) {
      await this.#closing.get(id);
    }

    const cottage = await this.#store.find(id);
    const restored = cottage && restoreRoom(cottage.room, STARTER_ROOM.finishes, RULES);

    if (!restored) {
      throw new Error(cottage ? `The room of cottage ${id} is damaged` : `There is no cottage ${id}`);
    }

    if (restored.lost) {
      console.warn(`Left out ${restored.lost} items that are not allowed in cottage ${id}`);
    }

    return new Draft({
      id,
      content: { room: restored.room, visitorLimit: cottage.visitorLimit },
      revision: cottage.revision,
      save: (saved) => this.#store.save(id, saved),
      onLost
    });
  }

  async close(draft: Draft): Promise<void> {
    const closing = draft.close();

    this.#closing.set(draft.id, closing);
    await closing;

    if (this.#closing.get(draft.id) === closing) {
      this.#closing.delete(draft.id);
    }
  }
}
