import { TRANSPARENT, type Colour } from './colour.ts';
import { HALF_TILE_HEIGHT, HALF_TILE_WIDTH, project, type ScreenPoint } from './iso.ts';
import { PixelBuffer } from './pixel-buffer.ts';

/** `a` and `b` are coordinates on the face, `sx` and `sy` are pixels in the canvas */
export type FacePaint = Colour | ((a: number, b: number, sx: number, sy: number) => Colour);

type Point3 = readonly [x: number, y: number, z: number];

/** A pixel buffer that can draw faces in the room, with the back corner of the floor at `origin` */
export class IsoCanvas extends PixelBuffer {
  readonly origin: ScreenPoint;

  constructor(width: number, height: number, origin: ScreenPoint) {
    super(width, height);
    this.origin = origin;
  }

  at(x: number, y: number, z = 0): ScreenPoint {
    const point = project(x, y, z);

    return { x: this.origin.x + point.x, y: this.origin.y + point.y };
  }

  /** A horizontal face. The paint gets `x` and `y`. */
  top(x0: number, x1: number, y0: number, y1: number, z: number, paint: FacePaint): void {
    this.#scan([[x0, y0, z], [x1, y0, z], [x0, y1, z], [x1, y1, z]], (sx, sy, across, down) => {
      const sum = (down + z) / HALF_TILE_HEIGHT;
      const x = (sum + across) / 2;
      const y = (sum - across) / 2;

      if (x >= x0 && x < x1 && y >= y0 && y < y1) {
        this.#paint(paint, x, y, sx, sy);
      }
    });
  }

  /** A vertical face on the plane `y`, which faces front-left. The paint gets `x` and `z`. */
  leftFace(y: number, x0: number, x1: number, z0: number, z1: number, paint: FacePaint): void {
    this.#scan([[x0, y, z0], [x1, y, z0], [x0, y, z1], [x1, y, z1]], (sx, sy, across, down) => {
      const x = across + y;
      const z = (x + y) * HALF_TILE_HEIGHT - down;

      if (x >= x0 && x < x1 && z >= z0 && z < z1) {
        this.#paint(paint, x, z, sx, sy);
      }
    });
  }

  /** A vertical face on the plane `x`, which faces front-right. The paint gets `y` and `z`. */
  rightFace(x: number, y0: number, y1: number, z0: number, z1: number, paint: FacePaint): void {
    this.#scan([[x, y0, z0], [x, y1, z0], [x, y0, z1], [x, y1, z1]], (sx, sy, across, down) => {
      const y = x - across;
      const z = (x + y) * HALF_TILE_HEIGHT - down;

      if (y >= y0 && y < y1 && z >= z0 && z < z1) {
        this.#paint(paint, y, z, sx, sy);
      }
    });
  }

  edge(from: Point3, to: Point3, colour: Colour): void {
    const start = this.at(...from);
    const end = this.at(...to);

    this.line(start.x, start.y, end.x, end.y, colour);
  }

  /** Visits every pixel near the given corners with the position of its centre relative to the origin */
  #scan(corners: Point3[], visit: (sx: number, sy: number, across: number, down: number) => void): void {
    const points = corners.map((corner) => this.at(...corner));
    const xs = points.map(({ x }) => x);
    const ys = points.map(({ y }) => y);
    const left = Math.max(0, Math.floor(Math.min(...xs)) - 1);
    const right = Math.min(this.width, Math.ceil(Math.max(...xs)) + 1);
    const top = Math.max(0, Math.floor(Math.min(...ys)) - 1);
    const bottom = Math.min(this.height, Math.ceil(Math.max(...ys)) + 1);

    for (let sy = top; sy < bottom; sy++) {
      for (let sx = left; sx < right; sx++) {
        visit(sx, sy, (sx + 0.5 - this.origin.x) / HALF_TILE_WIDTH, sy + 0.5 - this.origin.y);
      }
    }
  }

  #paint(paint: FacePaint, a: number, b: number, sx: number, sy: number): void {
    this.set(sx, sy, typeof paint === 'function' ? paint(a, b, sx, sy) : paint || TRANSPARENT);
  }
}
