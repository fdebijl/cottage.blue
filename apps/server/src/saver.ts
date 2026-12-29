/** How much can be lost if the server crashes, in milliseconds */
const SAVE_DELAY = 1000;
const RETRY_DELAY = 3000;

/** Docker gives a container 10 seconds to stop, so the last attempts cannot take long */
const LAST_ATTEMPTS = 5;
const LAST_RETRY_DELAY = 1000;

/** Saves something in the background: not too often, one attempt at a time, and again if it fails */
export class Saver {
  readonly #what: string;
  readonly #save: () => Promise<void>;
  #timer: NodeJS.Timeout | undefined;
  #queue: Promise<unknown> = Promise.resolve();
  #isClosing = false;

  /** `save` saves everything that has yet to be saved, which may be nothing. If it fails, it is called again later. */
  constructor(what: string, save: () => Promise<void>) {
    this.#what = what;
    this.#save = save;
  }

  /** Tells that there is something to save */
  notify(): void {
    this.#saveIn(SAVE_DELAY);
  }

  /** Saves what is left. Never fails, but does say so if it had to give up. */
  async close(): Promise<void> {
    this.#isClosing = true;
    clearTimeout(this.#timer);

    for (let attempt = 1; !await this.#attempt(); attempt++) {
      if (attempt === LAST_ATTEMPTS) {
        console.error(`Gave up on saving ${this.#what}, so the last changes are lost`);

        return;
      }

      await new Promise((resolve) => setTimeout(resolve, LAST_RETRY_DELAY));
    }
  }

  #saveIn(delay: number): void {
    if (this.#isClosing) {
      return;
    }

    this.#timer ??= setTimeout(async () => {
      this.#timer = undefined;

      if (!await this.#attempt()) {
        this.#saveIn(RETRY_DELAY);
      }
    }, delay);
  }

  /** Returns whether everything is saved */
  #attempt(): Promise<boolean> {
    const attempt = this.#queue.then(async () => {
      try {
        await this.#save();

        return true;
      } catch (error) {
        console.error(`Could not save ${this.#what}`, error);

        return false;
      }
    });

    this.#queue = attempt;

    return attempt;
  }
}
