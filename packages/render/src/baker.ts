import type { MothLook, RoomShell, Sheet } from '@cottage/art';

import type { BakeRequest, BakeResponse, FlatImage } from './bake.worker.ts';

type WithoutId<T> = T extends unknown ? Omit<T, 'id'> : never;

type Job = WithoutId<BakeRequest>;

/** Draws sprites in a worker, because a full set of poses would freeze a phone for a moment */
export class Baker {
  readonly #worker = new Worker(new URL('./bake.worker.ts', import.meta.url), { type: 'module' });
  readonly #waiting = new Map<number, { resolve: (result: Sheet | FlatImage) => void; reject: (error: Error) => void }>();
  #lastId = 0;

  constructor() {
    this.#worker.addEventListener('message', ({ data }: MessageEvent<BakeResponse>) => {
      const job = this.#waiting.get(data.id);

      this.#waiting.delete(data.id);

      if ('error' in data) {
        job?.reject(new Error(data.error));
      } else {
        job?.resolve(data.result);
      }
    });

    this.#worker.addEventListener('error', (event) => {
      this.#waiting.forEach(({ reject }) => reject(new Error(event.message || 'The bake worker did not start')));
      this.#waiting.clear();
    });
  }

  moth(look: MothLook): Promise<Sheet> {
    return this.#run({ kind: 'moth', look }) as Promise<Sheet>;
  }

  portrait(look: MothLook): Promise<FlatImage> {
    return this.#run({ kind: 'portrait', look }) as Promise<FlatImage>;
  }

  shell(shell: RoomShell): Promise<FlatImage> {
    return this.#run({ kind: 'shell', shell }) as Promise<FlatImage>;
  }

  #run(job: Job): Promise<Sheet | FlatImage> {
    const id = ++this.#lastId;

    return new Promise((resolve, reject) => {
      this.#waiting.set(id, { resolve, reject });
      this.#worker.postMessage({ ...job, id });
    });
  }
}
