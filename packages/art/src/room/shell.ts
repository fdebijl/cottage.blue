import { type FixtureKind, type Finishes, type RoomSize, type Wall } from '@cottage/core';

import { hex, mix, ramp, TRANSPARENT, type Colour } from '../colour.ts';
import type { WindowGlass } from '../fixtures/designs.ts';
import { IsoCanvas } from '../iso-canvas.ts';
import { HALF_TILE_HEIGHT, HALF_TILE_WIDTH } from '../iso.ts';
import { clamp, hash, valueNoise } from '../noise.ts';
import { floorPattern, wallPattern, type FloorPattern } from './finishes.ts';
import { WALL_HEIGHT } from './walls.ts';

/** Something on a wall that the timbers and the sunlight have to follow. It is drawn separately, on top of the shell. */
export interface ShellFixture {
  kind: FixtureKind;
  wall: Wall;
  /** Distance in tiles from the back corner */
  start: number;
  width: number;
  glass: WindowGlass | null;
}

export interface RoomShell {
  size: RoomSize;
  finishes: Finishes;
  fixtures: readonly ShellFixture[];
}

/** Thickness of the walls, in tiles */
const THICKNESS = 0.22;
/** Height of the stone foundation, in px */
const FOUNDATION = 14;

const INK = hex('#4b3429');
const SHADE = hex('#4b3040');
const PLASTER_SHADE = hex('#8a6a70');
const FLOOR_SHADE = hex('#5a3d3a');
const EARTH = hex('#a5815c');
const TIMBER = ramp('#a57c52', '#8f6743', '#7a5538');
const STONE = ramp('#b3a78f', '#a3967f', '#c2b69c', '#978b78');
const HIGHLIGHT = hex('#fff3d6');
const SUN = hex('#ffe9ad');

const drawFloor = (canvas: IsoCanvas, { width, depth }: RoomSize, pattern: FloorPattern): void =>
  canvas.top(0, width, 0, depth, 0, (x, y) =>
    (x < 0.2 || y < 0.2 ? mix(pattern(x, y), FLOOR_SHADE, 0.35) : pattern(x, y)));

/** How far the sun reaches into the room, in tiles, and how far it moves sideways per tile */
const SUN_START = 0.75;
const SUN_LENGTH = 1.9;
const SUN_SLANT = 0.45;

/** Sunlight through a window, hatched so that the floor shows through */
const drawSunPatch = (canvas: IsoCanvas, start: number, glass: WindowGlass, size: RoomSize): void => {
  const { from, to, mullions, isRound } = glass;
  const x0 = start + from + 0.25;
  const width = to - from - 0.1;
  const end = Math.min(size.depth, SUN_START + SUN_LENGTH);

  canvas.top(x0, Math.min(size.width, x0 + width + SUN_LENGTH * SUN_SLANT), SUN_START, end, 0, (x, y, sx, sy) => {
    const out = y - SUN_START;
    const across = x - out * SUN_SLANT - x0;
    const isBar = mullions.some((mullion) => Math.abs(across - ((mullion - from) / (to - from)) * width) < 0.05);
    const isOutside = isRound
      ? Math.hypot((across / width) * 2 - 1, (out / SUN_LENGTH) * 2 - 1) > 1
      : across < 0 || across > width;

    if (isBar || isOutside || (isRound && Math.abs(out - SUN_LENGTH / 2) < 0.06)) {
      return TRANSPARENT;
    }

    return mix(canvas.get(sx, sy), SUN, (sx + sy) % 4 < 2 ? 0.42 : 0.26);
  });
};

type Span = readonly [start: number, end: number];

/** Half the width of an upright timber, and the width of the ones at the ends of a wall, in tiles */
const POST = 0.11;
const FIRST_POST = 0.16;
const LAST_POST = 0.2;

/** A stretch of bare wall gets a timber about every so many tiles */
const BAY = 2;

/** Divides a wall into bays: one for every window and door, and an even number of tiles for whatever is left */
export const layOutBays = (length: number, openings: readonly Pick<ShellFixture, 'start' | 'width'>[]): Span[] => {
  const edges = [0, length, ...openings.flatMap(({ start, width }) => [start, start + width])];
  const joints = [...new Set(edges)].toSorted((a, b) => a - b);

  return joints.slice(1).flatMap((end, index) => {
    const start = joints[index]!;
    const isOpening = openings.some((opening) => opening.start === start);
    const count = isOpening ? 1 : Math.max(1, Math.round((end - start) / BAY));
    const jointAt = (bay: number): number => start + Math.round(((end - start) * bay) / count);

    return Array.from({ length: count }, (_, bay): Span => [jointAt(bay), jointAt(bay + 1)]);
  });
};

const timber = (along: number, z: number, isUpright: boolean, seed: number): Colour => {
  const grain = isUpright
    ? valueNoise(along * HALF_TILE_WIDTH * 0.9, z / 13, seed)
    : valueNoise(along * 2.2, z * 0.9, seed);

  return TIMBER[grain > 0.66 ? 0 : grain > 0.36 ? 1 : 2]!;
};

/** How far a point is from a line between two others */
const distanceToLine = (x: number, y: number, [x0, y0]: Span, [x1, y1]: Span): number => {
  const share = ((x - x0) * (x1 - x0) + (y - y0) * (y1 - y0)) / ((x1 - x0) ** 2 + (y1 - y0) ** 2);

  return Math.hypot(x - x0 - (x1 - x0) * clamp(share, 0, 1), y - y0 - (y1 - y0) * clamp(share, 0, 1));
};

type WallPaint = (along: number, z: number) => Colour;

const createWallPaint = (wall: Wall, { size, finishes, fixtures }: RoomShell): WallPaint => {
  const isLeft = wall === 'left';
  const seed = isLeft ? 1 : 0;
  const length = isLeft ? size.depth : size.width;
  const upper = wallPattern('wall', finishes[`${wall}Wall`]);
  const lower = wallPattern('panels', finishes[`${wall}Panels`]);
  const shade = (colour: Colour): Colour => (isLeft ? mix(colour, SHADE, 0.2) : colour);

  const mounted = fixtures.filter((fixture) => fixture.wall === wall);
  const bays = layOutBays(length, mounted.filter(({ kind }) => kind !== 'hanging'));
  const posts: Span[] = [
    [0, FIRST_POST],
    ...bays.slice(1).map(([start]): Span => [start - POST, start + POST]),
    [length - LAST_POST, length]
  ];

  // The left wall ends in a diagonal brace, if its last bay is wide enough and has nothing else in it
  const [braceStart, braceEnd] = bays.at(-1)!;
  const hasBrace = isLeft && braceEnd - braceStart >= BAY && !mounted.some(({ start, width }) => start + width > braceStart);
  const brace: [Span, Span] = [[(braceStart + POST) * HALF_TILE_WIDTH, 96], [(braceEnd - LAST_POST) * HALF_TILE_WIDTH, 37]];

  return (along, z) => {
    const px = along * HALF_TILE_WIDTH;
    const fromLeft = isLeft ? length * HALF_TILE_WIDTH - px : px;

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

    const rail = z + (valueNoise(px / 7, (seed + 1) * 3.1, 9) - 0.5) * 0.9;

    if (rail > 30 && rail < 37) {
      return rail < 31.1 || rail > 36 ? INK : shade(timber(along, z, false, 5));
    }

    if (z < 5) {
      return z > 4 ? INK : shade(timber(along, z, false, 12));
    }

    if (rail <= 30) {
      return shade(lower(fromLeft, z, seed));
    }

    if (hasBrace && along > braceStart) {
      const fromBrace = distanceToLine(px, z, ...brace);

      if (fromBrace < 4) {
        return fromBrace < 3 ? shade(timber(along, z, false, 8)) : INK;
      }
    }

    const isNearTimber = z > 89 || posts.some(([, end]) => along > end && along < end + 0.11);
    const finish = upper(fromLeft, z, seed);
    const colour = isNearTimber ? mix(finish, EARTH, 0.35) : finish;

    return isLeft ? mix(colour, PLASTER_SHADE, 0.2) : colour;
  };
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
export const drawShell = (shell: RoomShell): IsoCanvas => {
  const { size, finishes, fixtures } = shell;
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

  const topBeam = (x: number, y: number): Colour => {
    const [along, across] = x < 0 ? [y, x] : [x, y];

    return hex(valueNoise(along * 1.5, across * 40, 4) > 0.55 ? '#b08a5e' : '#c19b6c');
  };
  const beamEnd = (light: string, dark: string, stone: string) => (along: number, z: number): Colour =>
    hex(z < 0 ? stone : valueNoise(along * 30, z / 12, 2) > 0.5 ? light : dark);

  canvas.rightFace(width, -THICKNESS, depth, -FOUNDATION, 0, stones(0.3));
  canvas.leftFace(depth, -THICKNESS, width, -FOUNDATION, 0, stones(0.08));
  drawFloor(canvas, size, floorPattern(finishes.floor));

  for (const { wall, start, glass } of fixtures) {
    // The sun is at the upper left, behind the right wall
    if (glass && wall === 'right') {
      drawSunPatch(canvas, start, glass, size);
    }
  }

  canvas.rightFace(0, 0, depth, 0, WALL_HEIGHT, createWallPaint('left', shell));
  canvas.leftFace(0, 0, width, 0, WALL_HEIGHT, createWallPaint('right', shell));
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

  return canvas;
};
