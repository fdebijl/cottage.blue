import { randomUUID } from 'node:crypto';

import type { LiveContent } from '@cottage/core';
import type { SavedCottage } from '@cottage/db';

import { Saver } from './saver.ts';

export interface DraftOptions {
  id: string;
  content: LiveContent;
  revision: number;
  /** Returns the new revision, or null if someone else has saved the cottage since the one that this draft knows */
  save: (saved: SavedCottage) => Promise<number | null>;
  /** Called if someone else has saved this cottage, which means that this server should let go of it */
  onLost: () => void;
}

/** Keeps the saved version of an open cottage up to date, without saving every single edit */
export class Draft {
  readonly id: string;
  /** The cottage as it was opened */
  readonly content: LiveContent;
  readonly #options: DraftOptions;
  readonly #saver: Saver;
  readonly #writer = randomUUID();
  #revision: number;
  #unsaved: LiveContent | null = null;
  #isLost = false;

  constructor(options: DraftOptions) {
    this.id = options.id;
    this.content = options.content;
    this.#options = options;
    this.#revision = options.revision;
    this.#saver = new Saver(`cottage ${options.id}`, () => this.#save());
  }

  change(content: LiveContent): void {
    this.#unsaved = content;
    this.#saver.notify();
  }

  /** Saves what is left */
  close(): Promise<void> {
    return this.#saver.close();
  }

  async #save(): Promise<void> {
    const content = this.#unsaved;

    if (!content || this.#isLost) {
      return;
    }

    const revision = await this.#options.save({ ...content, revision: this.#revision, writer: this.#writer });

    // There may be a newer version by now
    if (this.#unsaved === content) {
      this.#unsaved = null;
    }

    if (revision === null) {
      console.error(`Cottage ${this.id} is also open on another server`);
      this.#isLost = true;
      this.#options.onLost();
    } else {
      this.#revision = revision;
    }
  }
}
