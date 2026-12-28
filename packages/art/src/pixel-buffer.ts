import { mix, TRANSPARENT, type Colour, type Ramp } from './colour.ts';
import { hash } from './noise.ts';

export interface Bounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type Fill = Colour | ((x: number, y: number) => Colour);

export interface EllipseOptions {
  /** Exponent of the superellipse: 2 is an ellipse, higher is boxier */
  exponent?: number;
  /** Roughens the shading, from 0 (smooth) to about 1 */
  noise?: number;
  seed?: number;
  clip?: (x: number, y: number) => boolean;
}

const toRamp = (fill: Colour | Ramp): Ramp => (typeof fill === 'number' ? [fill] : fill);

const toneAt = (ramp: Ramp, position: number): Colour =>
  ramp[Math.max(0, Math.min(ramp.length - 1, Math.floor(position * ramp.length)))]!;

/** A grid of hard-edged pixels with the shapes that sprites are drawn from. Light comes from the upper left. */
export class PixelBuffer {
  readonly width: number;
  readonly height: number;
  /** Read this freely, but draw with the methods below */
  readonly data: Uint32Array;
  /** The area that may hold drawn pixels, so that the slow operations can skip the rest */
  #left: number;
  #top: number;
  #right = -1;
  #bottom = -1;

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.data = new Uint32Array(width * height);
    this.#left = width;
    this.#top = height;
  }

  #put(x: number, y: number, colour: Colour): void {
    this.data[y * this.width + x] = colour;

    if (x < this.#left) {
      this.#left = x;
    }

    if (x > this.#right) {
      this.#right = x;
    }

    if (y < this.#top) {
      this.#top = y;
    }

    if (y > this.#bottom) {
      this.#bottom = y;
    }
  }

  get(x: number, y: number): Colour {
    return x >= 0 && y >= 0 && x < this.width && y < this.height ? this.data[y * this.width + x]! : TRANSPARENT;
  }

  /** Rounds to the nearest pixel. Transparent colours and pixels outside the buffer are ignored. */
  set(x: number, y: number, colour: Colour): void {
    const px = Math.round(x);
    const py = Math.round(y);

    if (colour !== TRANSPARENT && px >= 0 && py >= 0 && px < this.width && py < this.height) {
      this.#put(px, py, colour);
    }
  }

  tint(x: number, y: number, colour: Colour, amount: number): void {
    const current = this.get(x, y);

    if (current !== TRANSPARENT) {
      this.set(x, y, mix(current, colour, amount));
    }
  }

  clear(): void {
    for (let y = this.#top; y <= this.#bottom; y++) {
      this.data.fill(TRANSPARENT, y * this.width + this.#left, y * this.width + this.#right + 1);
    }

    this.#left = this.width;
    this.#top = this.height;
    this.#right = -1;
    this.#bottom = -1;
  }

  rect(x: number, y: number, width: number, height: number, colour: Colour): void {
    for (let row = 0; row < height; row++) {
      for (let column = 0; column < width; column++) {
        this.set(x + column, y + row, colour);
      }
    }
  }

  line(fromX: number, fromY: number, toX: number, toY: number, colour: Colour, thickness = 1): void {
    let x = Math.round(fromX);
    let y = Math.round(fromY);
    const endX = Math.round(toX);
    const endY = Math.round(toY);
    const dx = Math.abs(endX - x);
    const dy = -Math.abs(endY - y);
    const stepX = x < endX ? 1 : -1;
    const stepY = y < endY ? 1 : -1;
    let error = dx + dy;

    for (;;) {
      this.rect(x, y, thickness, thickness, colour);

      if (x === endX && y === endY) {
        return;
      }

      const doubled = 2 * error;

      if (doubled >= dy) {
        error += dy;
        x += stepX;
      }

      if (doubled <= dx) {
        error += dx;
        y += stepY;
      }
    }
  }

  polygon(points: readonly (readonly [number, number])[], fill: Fill): void {
    const colourAt = typeof fill === 'function' ? fill : () => fill;
    const xs = points.map(([x]) => x);
    const ys = points.map(([, y]) => y);

    for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
      for (let x = Math.floor(Math.min(...xs)); x <= Math.max(...xs); x++) {
        let inside = false;

        points.forEach(([ax, ay], index) => {
          const [bx, by] = points[(index + points.length - 1) % points.length]!;

          // The offset keeps corners that sit exactly on a pixel row from being counted twice
          if (ay > y + 0.01 !== by > y + 0.01 && x < ((bx - ax) * (y + 0.01 - ay)) / (by - ay) + ax) {
            inside = !inside;
          }
        });

        if (inside) {
          this.set(x, y, colourAt(x, y));
        }
      }
    }
  }

  ellipse(cx: number, cy: number, rx: number, ry: number, fill: Colour | Ramp, options: EllipseOptions = {}): void {
    const { exponent = 2, noise = 0, seed = 1, clip } = options;
    const tones = toRamp(fill);

    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) {
      for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
        const nx = (x - cx) / rx;
        const ny = (y - cy) / ry;
        const isStrayTip = (rx > 2.5 && Math.abs(nx) > 0.999) || (ry > 2.5 && Math.abs(ny) > 0.999);

        if (Math.abs(nx) ** exponent + Math.abs(ny) ** exponent > 1 || isStrayTip || (clip && !clip(x, y))) {
          continue;
        }

        const nz = Math.sqrt(Math.max(0, 1 - Math.min(1, nx * nx + ny * ny)));
        const grain = noise ? (hash(x >> 1, y >> 1, seed) - 0.5) * noise : 0;
        const light = -0.5 * nx - 0.65 * ny + 0.57 * nz + grain;

        this.set(x, y, toneAt(tones, (0.95 - light) / 1.5));
      }
    }
  }

  /** A line with round ends whose radius changes from one end to the other */
  capsule(x0: number, y0: number, x1: number, y1: number, r0: number, r1: number, fill: Colour | Ramp): void {
    const tones = toRamp(fill);
    const length = Math.hypot(x1 - x0, y1 - y0) || 1;
    const margin = Math.max(r0, r1) + 1;

    for (let y = Math.floor(Math.min(y0, y1) - margin); y <= Math.max(y0, y1) + margin; y++) {
      for (let x = Math.floor(Math.min(x0, x1) - margin); x <= Math.max(x0, x1) + margin; x++) {
        const along = ((x - x0) * (x1 - x0) + (y - y0) * (y1 - y0)) / length / length;
        const t = Math.max(0, Math.min(1, along));
        const px = x0 + (x1 - x0) * t;
        const py = y0 + (y1 - y0) * t;
        const radius = r0 + (r1 - r0) * t;

        if (Math.hypot(x - px, y - py) <= radius) {
          const light = (-(x - px) * 0.75 - (y - py) * 0.5) / radius;

          this.set(x, y, toneAt(tones, (1 - light) / 2));
        }
      }
    }
  }

  /** Draws rows of characters, where each character is a key in `colours` and any other is skipped */
  stamp(x: number, y: number, rows: readonly string[], colours: Readonly<Record<string, Colour>>): void {
    rows.forEach((row, rowIndex) => {
      [...row].forEach((key, column) => this.set(x + column, y + rowIndex, colours[key] ?? TRANSPARENT));
    });
  }

  /** Adds a 1px line around everything drawn so far */
  outline(colour: Colour | ((neighbour: Colour) => Colour)): void {
    const colourFor = typeof colour === 'function' ? colour : () => colour;
    const edge: [x: number, y: number, colour: Colour][] = [];

    for (let y = Math.max(0, this.#top - 1); y <= Math.min(this.height - 1, this.#bottom + 1); y++) {
      for (let x = Math.max(0, this.#left - 1); x <= Math.min(this.width - 1, this.#right + 1); x++) {
        if (this.data[y * this.width + x] === TRANSPARENT) {
          const neighbour = this.get(x + 1, y) || this.get(x - 1, y) || this.get(x, y + 1) || this.get(x, y - 1);

          if (neighbour !== TRANSPARENT) {
            edge.push([x, y, colourFor(neighbour)]);
          }
        }
      }
    }

    for (const [x, y, value] of edge) {
      this.#put(x, y, value);
    }
  }

  /** Draws another buffer on top of this one, `x` and `y` being whole pixels */
  blit(source: PixelBuffer, x = 0, y = 0): void {
    for (let row = Math.max(source.#top, -y); row <= Math.min(source.#bottom, this.height - 1 - y); row++) {
      for (let column = Math.max(source.#left, -x); column <= Math.min(source.#right, this.width - 1 - x); column++) {
        const colour = source.data[row * source.width + column]!;

        if (colour !== TRANSPARENT) {
          this.#put(column + x, row + y, colour);
        }
      }
    }
  }

  /** The smallest rectangle that holds every drawn pixel, or null for an empty buffer */
  bounds(): Bounds | null {
    return this.#right < 0
      ? null
      : {
        x: this.#left,
        y: this.#top,
        width: this.#right - this.#left + 1,
        height: this.#bottom - this.#top + 1
      };
  }
}
