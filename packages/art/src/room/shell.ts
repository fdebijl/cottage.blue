import type { RoomSize } from '@cottage/core';

import { hex, mix, ramp, TRANSPARENT, type Colour } from '../colour.ts';
import { IsoCanvas } from '../iso-canvas.ts';
import { HALF_TILE_HEIGHT, HALF_TILE_WIDTH } from '../iso.ts';
import { clamp, hash, valueNoise } from '../noise.ts';

/** The left wall is the plane `x = 0`, the right wall is `y = 0` */
export type Wall = 'left' | 'right';

export interface WindowOpening {
  wall: Wall;
  /** Distance in tiles from the back corner */
  start: number;
  width: number;
}

export interface RoomShell {
  size: RoomSize;
  windows: readonly WindowOpening[];
}

export const WALL_HEIGHT = 104;

/** Thickness of the walls, in tiles */
const THICKNESS = 0.22;
/** Height of the stone foundation, in px */
const FOUNDATION = 14;
const WINDOW_BOTTOM = 42;
const WINDOW_TOP = 84;

const INK = hex('#4b3429');
const SHADE = hex('#4b3040');
const PLASTER_SHADE = hex('#8a6a70');
const FLOOR_SHADE = hex('#5a3d3a');
const TIMBER = ramp('#a57c52', '#8f6743', '#7a5538');
const BOARDS = ramp('#c99e6b', '#c09261', '#d1a874', '#b98a5c');
const BOARD_GAP = hex('#6d4a35');
const BOARD_DARK = hex('#7d5438');
const BOARD_LIGHT = hex('#f3d9a2');
const PANELS = ramp('#93a07a', '#8a9874', '#9aa682', '#8c9c7c');
const PLASTER = ramp('#f6e9cb', '#eedfbd', '#e4d2ac', '#d8c298');
const STONE = ramp('#b3a78f', '#a3967f', '#c2b69c', '#978b78');
const HIGHLIGHT = hex('#fff3d6');
const SUN = hex('#ffe9ad');

/** Where each floorboard starts, in tiles. Uneven on purpose. */
const boardEdges = (depth: number): number[] => {
  const edges = [0];

  while (edges.at(-1)! < depth) {
    edges.push(edges.at(-1)! + 0.46 + hash(edges.length, 13) * 0.2);
  }

  return edges;
};

const drawFloor = (canvas: IsoCanvas, { width, depth }: RoomSize): void => {
  const edges = boardEdges(depth);
  const boardLength = 2.7;

  canvas.top(0, width, 0, depth, 0, (x, y) => {
    const wobbled = y + (valueNoise(x * 2.3, y * 0.7, 3) - 0.5) * 0.05;
    const row = Math.max(0, edges.findLastIndex((edge) => edge <= wobbled));
    const shifted = x + hash(row, 4) * 2.4;
    const board = Math.floor(shifted / boardLength);
    const fromEnd = shifted % boardLength;
    const fromEdge = wobbled - edges[row]!;

    if (fromEdge < 0.055 || fromEnd < 0.045) {
      return BOARD_GAP;
    }

    const isPegColumn = (fromEnd > 0.1 && fromEnd < 0.17)
      || (fromEnd > boardLength - 0.14 && fromEnd < boardLength - 0.07);

    if (isPegColumn && Math.abs(fromEdge - 0.27) < 0.06) {
      return INK;
    }

    const grain = valueNoise(x * 1.8 + board * 9, y * 17, row + 2);
    const base = BOARDS[Math.floor(hash(board, row, 7) * BOARDS.length)]!;
    const streaked = grain > 0.7 ? mix(base, BOARD_DARK, 0.28) : grain < 0.25 ? mix(base, BOARD_LIGHT, 0.35) : base;

    return x < 0.2 || y < 0.2 ? mix(streaked, FLOOR_SHADE, 0.35) : streaked;
  });
};

/** Sunlight through a window, hatched so that the floorboards show through */
const drawSunPatch = (canvas: IsoCanvas, { start, width }: WindowOpening, size: RoomSize): void => {
  const x0 = start + width * 0.25;
  const y0 = 0.75;
  const paneWidth = width - 0.3;
  const right = Math.min(size.width, x0 + paneWidth + 1);

  canvas.top(x0, right, y0, Math.min(size.depth, y0 + 1.9), 0, (x, y, sx, sy) => {
    const across = x - (y - y0) * 0.45 - x0;

    if (across < 0 || across > paneWidth || Math.abs(across - paneWidth / 2) < 0.05) {
      return TRANSPARENT;
    }

    return mix(canvas.get(sx, sy), SUN, (sx + sy) % 4 < 2 ? 0.42 : 0.26);
  });
};

type Span = readonly [start: number, end: number];

/** Upright timbers: at both ends, beside every window, and in the middle of what would be a long bare stretch */
const layOutPosts = (length: number, openings: readonly WindowOpening[]): Span[] => {
  const posts: Span[] = [
    [0, 0.16],
    ...openings.flatMap(({ start, width }): Span[] => [
      [start - 0.5, start - 0.28],
      [start + width + 0.28, start + width + 0.5]
    ]),
    [length - 0.2, length]
  ];

  posts.sort(([a], [b]) => a - b);

  const extra = posts.slice(1).flatMap(([end], index): Span[] => {
    const start = posts[index]![1];
    const isWindow = openings.some((opening) => opening.start > start && opening.start < end);
    const middle = (start + end) / 2;

    return end - start > 2.4 && !isWindow ? [[middle - 0.11, middle + 0.11]] : [];
  });

  return [...posts, ...extra];
};

const timber = (along: number, z: number, isUpright: boolean, seed: number): Colour => {
  const grain = isUpright
    ? valueNoise(along * HALF_TILE_WIDTH * 0.9, z / 13, seed)
    : valueNoise(along * 2.2, z * 0.9, seed);

  return TIMBER[grain > 0.66 ? 0 : grain > 0.36 ? 1 : 2]!;
};

type WallPaint = (along: number, z: number) => Colour;

const createWallPaint = (wall: Wall, length: number, openings: readonly WindowOpening[]): WallPaint => {
  const isLeft = wall === 'left';
  const side = isLeft ? 1 : 0;
  const posts = layOutPosts(length, openings);
  const shade = (colour: Colour): Colour => (isLeft ? mix(colour, SHADE, 0.2) : colour);

  return (along, z) => {
    const px = along * HALF_TILE_WIDTH;

    if (z > 93) {
      return z < 94.2 ? INK : shade(timber(along, z, false, 3));
    }

    for (const [start, end] of posts) {
      if (along >= start && along < end) {
        const isEdge = ((along - start) * HALF_TILE_WIDTH < 1 && start > 0)
          || ((end - along) * HALF_TILE_WIDTH < 1 && end < length);

        return isEdge ? INK : shade(timber(along, z, true, Math.floor(start * 9)));
      }
    }

    const rail = z + (valueNoise(px / 7, (side + 1) * 3.1, 9) - 0.5) * 0.9;

    if (rail > 30 && rail < 37) {
      return rail < 31.1 || rail > 36 ? INK : shade(timber(along, z, false, 5));
    }

    if (z < 5) {
      return z > 4 ? INK : shade(timber(along, z, false, 12));
    }

    if (rail <= 30) {
      const panel = Math.floor(px / 7);
      const fromEdge = px - panel * 7;

      if (fromEdge < 1) {
        return hex('#5d6a50');
      }

      const base = PANELS[Math.floor(hash(panel, side, 4) * PANELS.length)]!;
      const face = valueNoise(px, z / 9, 6) > 0.7 ? hex('#808e6b') : base;

      return mix(fromEdge < 2.2 ? hex('#adb891') : face, SHADE, isLeft ? 0.18 : 0);
    }

    const blotch = valueNoise(px / 17, z / 10, side + 20) * 0.65 + valueNoise(px / 5, z / 4, side + 30) * 0.35;
    const isSpeck = hash(Math.floor(px), Math.floor(z), 5) > 0.992;
    const isNearTimber = z > 89 || posts.some(([, end]) => along > end && along < end + 0.11);
    const plaster = PLASTER[blotch > 0.62 ? 0 : blotch > 0.4 ? 1 : blotch > 0.27 ? 2 : 3]!;
    const colour = isSpeck ? hex('#c9b086') : isNearTimber ? mix(plaster, hex('#a5815c'), 0.35) : plaster;

    return isLeft ? mix(colour, PLASTER_SHADE, 0.2) : colour;
  };
};

/** A window with leaded, diamond-shaped panes */
const drawWindow = (canvas: IsoCanvas, { wall, start, width }: WindowOpening): void => {
  const isLeft = wall === 'left';
  const end = start + width;
  const middle = (start + end) / 2;
  const shade = (colour: Colour): Colour => (isLeft ? mix(colour, SHADE, 0.2) : colour);

  const face = (from: number, to: number, z0: number, z1: number, paint: WallPaint): void =>
    (isLeft ? canvas.rightFace(0, from, to, z0, z1, paint) : canvas.leftFace(0, from, to, z0, z1, paint));

  face(start - 0.16, end + 0.16, WINDOW_BOTTOM - 5, WINDOW_TOP + 5, (along, z) => {
    const fromSide = Math.min(along - start + 0.16, end + 0.16 - along) * HALF_TILE_WIDTH;
    const isEdge = fromSide < 1 || Math.min(z - WINDOW_BOTTOM + 5, WINDOW_TOP + 5 - z) < 1;

    return isEdge ? INK : shade(hex(valueNoise(along * 9, z / 3, 4) > 0.6 ? '#b98f5f' : '#a57c50'));
  });

  face(start, end, WINDOW_BOTTOM, WINDOW_TOP, (along, z) => {
    const x = (along - start) * HALF_TILE_WIDTH;
    const y = z - WINDOW_BOTTOM;
    const fromMullion = Math.abs(along - middle);

    if (x < 1 || y < 1 || y > 41 || x > width * HALF_TILE_WIDTH - 1) {
      return INK;
    }

    if (fromMullion < 0.055) {
      return fromMullion > 0.035 ? INK : shade(hex('#b98f5f'));
    }

    const pane = 9;
    const up = x * 1.25 + y;
    const down = x * 1.25 - y;
    const isLead = (value: number): boolean => ((value % pane) + pane) % pane < 1.1;

    if (isLead(up) || isLead(down)) {
      return shade(hex('#5d5348'));
    }

    const glint = hash(Math.floor(up / pane), Math.floor(down / pane + 20), (isLeft ? 1 : 0) + 2);

    if (y < 12 + Math.sin(x / 7) * 3) {
      return shade(hex(glint > 0.5 ? '#a9b27a' : '#97a36c'));
    }

    return shade(hex(glint > 0.8 ? '#f8edc6' : glint > 0.4 ? '#d9dfc0' : '#c5d3bd'));
  });

  face(start - 0.26, end + 0.26, WINDOW_BOTTOM - 10, WINDOW_BOTTOM - 5, (along, z) => {
    const isEdge = z < WINDOW_BOTTOM - 9 || z > WINDOW_BOTTOM - 6 || along < start - 0.23 || along > end + 0.23;

    return isEdge ? INK : shade(hex('#c49b69'));
  });
};

const stones = (shade: number) => (along: number, z: number): Colour => {
  const course = Math.floor(-z / 7);
  const fromTop = -z - course * 7;
  const shifted = along + course * 0.31;
  const stone = Math.floor(shifted / 0.62);

  if ((shifted - stone * 0.62) * HALF_TILE_WIDTH < 1.2 || fromTop < 1) {
    return INK;
  }

  const base = STONE[Math.floor(clamp(hash(stone, course, 3), 0, 0.999) * STONE.length)]!;

  return mix(fromTop < 2.3 ? mix(base, HIGHLIGHT, 0.35) : base, SHADE, shade);
};

/** Draws the floor, both back walls and the foundation. Everything else in the room goes on top of it. */
export const drawShell = ({ size, windows }: RoomShell): IsoCanvas => {
  const { width, depth } = size;
  const margin = 2;

  const canvas = new IsoCanvas(
    Math.ceil((width + depth + THICKNESS * 2) * HALF_TILE_WIDTH) + margin * 2,
    Math.ceil((width + depth + THICKNESS * 2) * HALF_TILE_HEIGHT) + WALL_HEIGHT + FOUNDATION + margin * 2,
    {
      x: Math.ceil((depth + THICKNESS) * HALF_TILE_WIDTH) + margin,
      y: Math.ceil(THICKNESS * 2 * HALF_TILE_HEIGHT) + WALL_HEIGHT + margin
    }
  );

  const openings = (wall: Wall): WindowOpening[] => windows.filter((opening) => opening.wall === wall);
  const topBeam = (x: number, y: number): Colour => {
    const [along, across] = x < 0 ? [y, x] : [x, y];

    return hex(valueNoise(along * 1.5, across * 40, 4) > 0.55 ? '#b08a5e' : '#c19b6c');
  };
  const beamEnd = (light: string, dark: string, stone: string) => (along: number, z: number): Colour =>
    hex(z < 0 ? stone : valueNoise(along * 30, z / 12, 2) > 0.5 ? light : dark);

  canvas.rightFace(width, -THICKNESS, depth, -FOUNDATION, 0, stones(0.3));
  canvas.leftFace(depth, -THICKNESS, width, -FOUNDATION, 0, stones(0.08));
  drawFloor(canvas, size);
  openings('right').forEach((opening) => drawSunPatch(canvas, opening, size));
  canvas.rightFace(0, 0, depth, 0, WALL_HEIGHT, createWallPaint('left', depth, openings('left')));
  canvas.leftFace(0, 0, width, 0, WALL_HEIGHT, createWallPaint('right', width, openings('right')));
  canvas.top(-THICKNESS, 0, -THICKNESS, depth, WALL_HEIGHT, topBeam);
  canvas.top(-THICKNESS, width, -THICKNESS, 0, WALL_HEIGHT, topBeam);
  canvas.leftFace(depth, -THICKNESS, 0, -FOUNDATION, WALL_HEIGHT, beamEnd('#94704a', '#86623f', '#8b7f6c'));
  canvas.rightFace(width, -THICKNESS, 0, -FOUNDATION, WALL_HEIGHT, beamEnd('#6d4d36', '#60422f', '#6f6559'));

  const back = -THICKNESS;
  const top = WALL_HEIGHT;
  const bottom = -FOUNDATION;

  for (const [from, to] of [
    [[back, back, top], [width, back, top]],
    [[back, back, top], [back, depth, top]],
    [[0, 0, top], [width, 0, top]],
    [[0, 0, top], [0, depth, top]],
    [[back, depth, top], [back, depth, bottom]],
    [[0, depth, top], [0, depth, 0]],
    [[width, back, top], [width, back, bottom]],
    [[width, 0, top], [width, 0, 0]],
    [[back, depth, top], [0, depth, top]],
    [[width, back, top], [width, 0, top]],
    [[0, 0, 0], [0, 0, top]],
    [[0, depth, 0], [width, depth, 0]],
    [[width, 0, 0], [width, depth, 0]],
    [[0, 0, 0], [width, 0, 0]],
    [[0, 0, 0], [0, depth, 0]],
    [[width, depth, 0], [width, depth, bottom]],
    [[back, depth, bottom], [width, depth, bottom]],
    [[width, back, bottom], [width, depth, bottom]]
  ] as const) {
    canvas.edge(from, to, INK);
  }

  windows.forEach((opening) => drawWindow(canvas, opening));

  return canvas;
};
