import { rotateFootprint, rotatePoint, type Footprint, type Rotation } from '@cottage/core';

import { hex, mix, TRANSPARENT, withAlpha, type Colour } from '../colour.ts';
import { isBehind, paintOrder, type Box } from '../depth.ts';
import { IsoCanvas } from '../iso-canvas.ts';
import { HALF_TILE_HEIGHT, HALF_TILE_WIDTH } from '../iso.ts';

export const INK = hex('#4b3429');

const SHADE = hex('#4b3040');
const HIGHLIGHT = hex('#fff3d6');
const SHADOW = withAlpha(hex('#5a3d3a'), 0.35);

/** Paints a side of a block, by the distance in px from its left edge as you look at it, and from its bottom */
export type SidePattern = (fromLeft: number, fromBottom: number) => Colour;

export type SidePaint = Colour | SidePattern;

/** Paints the top of a block by the position in the unrotated piece, in tiles */
export type TopPaint = Colour | ((x: number, y: number) => Colour);

/** A box in an unrotated piece of furniture, whose front faces the positive `y` direction */
export interface Block extends Box {
  /** Used for every side without its own paint */
  side: SidePaint;
  front?: SidePaint;
  back?: SidePaint;
  left?: SidePaint;
  right?: SidePaint;
  /** A lighter tone of the sides by default */
  top?: TopPaint;
  /** Cuts this many pixels off the outer corners */
  round?: number;
}

type Side = 'front' | 'right' | 'back' | 'left';

/** Which sides end up facing the viewer, by rotation */
const VISIBLE_SIDES: readonly { onLeft: Side; onRight: Side }[] = [
  { onLeft: 'front', onRight: 'right' },
  { onLeft: 'right', onRight: 'back' },
  { onLeft: 'back', onRight: 'left' },
  { onLeft: 'left', onRight: 'front' }
];

const rotateBox = <T extends Box>(footprint: Footprint, box: T, rotation: Rotation): T => {
  const a = rotatePoint(footprint, { x: box.x0, y: box.y0 }, rotation);
  const b = rotatePoint(footprint, { x: box.x1, y: box.y1 }, rotation);

  return {
    ...box,
    x0: Math.min(a.x, b.x),
    x1: Math.max(a.x, b.x),
    y0: Math.min(a.y, b.y),
    y1: Math.max(a.y, b.y)
  };
};

const evaluate = (paint: SidePaint, a: number, b: number): Colour => (typeof paint === 'function' ? paint(a, b) : paint);

/** Parts that start higher than this do not cast a shadow, because it would fall too far away */
const SHADOW_REACH = 20;

/** Room around the footprint for parts that stick out */
const MARGIN = 12;

const createCanvas = ({ width, depth }: Footprint, height: number): IsoCanvas => new IsoCanvas(
  (width + depth) * HALF_TILE_WIDTH + MARGIN * 2,
  (width + depth) * HALF_TILE_HEIGHT + height + MARGIN * 2,
  { x: depth * HALF_TILE_WIDTH + MARGIN, y: height + MARGIN }
);

interface Faces {
  image: IsoCanvas;
  /** Which face each pixel shows, as the index of its block times three plus the face, plus one */
  owners: Uint16Array;
}

const drawFaces = (blocks: readonly Block[], footprint: Footprint, rotation: Rotation, height: number): Faces => {
  const image = createCanvas(rotateFootprint(footprint, rotation), height);
  const owners = new Uint16Array(image.width * image.height);
  const { onLeft, onRight } = VISIBLE_SIDES[rotation]!;

  blocks.forEach((unrotated, index) => {
    const block = rotateBox(footprint, unrotated, rotation);
    const { x0, x1, y0, y1, z0, z1, round = 0 } = block;

    const own = (face: number, sx: number, sy: number, colour: Colour): Colour => {
      if (colour !== TRANSPARENT) {
        owners[sy * image.width + sx] = index * 3 + face + 1;
      }

      return colour;
    };

    const leftPaint = block[onLeft] ?? block.side;
    const rightPaint = block[onRight] ?? block.side;

    image.leftFace(y1, x0, x1, z0, z1, (x, z, sx, sy) => {
      const fromLeft = (x - x0) * HALF_TILE_WIDTH;

      return own(0, sx, sy, fromLeft + z1 - z < round ? TRANSPARENT : evaluate(leftPaint, fromLeft, z - z0));
    });

    image.rightFace(x1, y0, y1, z0, z1, (y, z, sx, sy) => {
      const fromLeft = (y1 - y) * HALF_TILE_WIDTH;
      const fromRight = (y - y0) * HALF_TILE_WIDTH;
      const colour = evaluate(rightPaint, fromLeft, z - z0);

      return own(1, sx, sy, fromRight + z1 - z < round || !colour ? TRANSPARENT : mix(colour, SHADE, 0.3));
    });

    image.top(x0, x1, y0, y1, z1, (x, y, sx, sy) => {
      const fromLeftCorner = (x - x0 + (y1 - y)) * HALF_TILE_WIDTH;
      const fromRightCorner = (x1 - x + (y - y0)) * HALF_TILE_WIDTH;
      const fromBackCorner = (x - x0 + (y - y0)) * HALF_TILE_HEIGHT;

      if (Math.min(fromLeftCorner, fromRightCorner, fromBackCorner) < round) {
        return TRANSPARENT;
      }

      if (typeof block.top === 'function') {
        const inverse = ((4 - rotation) % 4) as Rotation;
        const local = rotatePoint(rotateFootprint(footprint, rotation), { x, y }, inverse);

        return own(2, sx, sy, block.top(local.x, local.y));
      }

      return own(2, sx, sy, block.top ?? mix(evaluate(block.side, 0, 0), HIGHLIGHT, 0.35));
    });
  });

  return { image, owners };
};

/** Inks the edges where two faces meet, always 1px wide. Lines are drawn on the upper or left face of the two. */
const inkEdges = ({ image, owners }: Faces): void => {
  const { width, height } = image;
  const ownerAt = (x: number, y: number): number => owners[y * width + x]!;

  for (let y = 0; y < height - 1; y++) {
    for (let x = 0; x < width - 1; x++) {
      const owner = ownerAt(x, y);
      const below = ownerAt(x, y + 1);
      const right = ownerAt(x + 1, y);

      if (!owner) {
        continue;
      }

      // Slanted lines follow from the pixel below. Checking the pixel to the right as well would thicken every step.
      const isSlanted = below && below !== owner;
      const isVertical = right && right !== owner && below === owner && ownerAt(x + 1, y + 1) === right;

      if (isSlanted || isVertical) {
        image.set(x, y, INK);
      }
    }
  }
};

export interface FurnitureView {
  /** The whole piece */
  image: IsoCanvas;
  /** The parts that cover someone who sits in it, or null if nothing does */
  front: IsoCanvas | null;
  shadow: IsoCanvas;
}

export interface Solid {
  footprint: Footprint;
  height: number;
  blocks: readonly Block[];
  /** The space of whoever uses it, such as the area above the seat of a sofa */
  occupied?: Box;
}

/** Copies the blocks that are in front of the occupied space, together with the ink around them */
const drawCovers = (
  { image, owners }: Faces,
  blocks: readonly Block[],
  occupied: Box,
  footprint: Footprint,
  rotation: Rotation
): IsoCanvas | null => {
  const space = rotateBox(footprint, occupied, rotation);
  const covers = blocks.map((block) => isBehind(space, rotateBox(footprint, block, rotation)));

  if (!covers.some(Boolean)) {
    return null;
  }

  const front = new IsoCanvas(image.width, image.height, image.origin);

  const isCover = (x: number, y: number): boolean => {
    const owner = owners[y * image.width + x];

    return !!owner && covers[Math.floor((owner - 1) / 3)]!;
  };

  for (let y = 0; y < image.height; y++) {
    for (let x = 0; x < image.width; x++) {
      const isInkAround = image.get(x, y) === INK
        && (isCover(x, y + 1) || isCover(x + 1, y) || isCover(x, y - 1) || isCover(x - 1, y));

      if (isCover(x, y) || isInkAround) {
        front.set(x, y, image.get(x, y));
      }
    }
  }

  return front;
};

/** Draws one of the four views. The light stays at the upper left, so views are never mirror images. */
export const drawSolid = ({ footprint, height, blocks, occupied }: Solid, rotation: Rotation): FurnitureView => {
  const rotated = paintOrder(blocks, (block) => rotateBox(footprint, block, rotation));
  const faces = drawFaces(rotated, footprint, rotation, height);
  const { image } = faces;

  inkEdges(faces);

  const shadow = createCanvas(rotateFootprint(footprint, rotation), height);

  for (const block of blocks.filter(({ z0 }) => z0 < SHADOW_REACH)) {
    const { x0, x1, y0, y1 } = rotateBox(footprint, block, rotation);

    shadow.top(x0, x1 + 0.18, y0, y1 + 0.1, 0, SHADOW);
  }

  image.outline(INK);

  return { image, front: occupied ? drawCovers(faces, rotated, occupied, footprint, rotation) : null, shadow };
};
