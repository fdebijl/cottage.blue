export interface FrameSummary {
  framesPerSecond: number;
  /** The longest time between two frames, in milliseconds */
  slowestFrame: number;
  /** Average time spent on our own code per frame, in milliseconds */
  work: number;
}

const WINDOW = 120;

/** Remembers how smoothly the last couple of seconds ran */
export class FrameStats {
  #frames: { interval: number; work: number }[] = [];

  add(interval: number, work: number): void {
    this.#frames.push({ interval, work });

    if (this.#frames.length > WINDOW) {
      this.#frames.shift();
    }
  }

  summarize(): FrameSummary {
    const count = this.#frames.length || 1;
    const total = this.#frames.reduce((sum, { interval }) => sum + interval, 0);

    return {
      framesPerSecond: total ? (count * 1000) / total : 0,
      slowestFrame: Math.max(0, ...this.#frames.map(({ interval }) => interval)),
      work: this.#frames.reduce((sum, { work }) => sum + work, 0) / count
    };
  }
}
