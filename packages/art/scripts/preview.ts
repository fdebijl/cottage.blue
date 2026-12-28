import { isOnWall, ROTATIONS, rotateFootprint, STARTER_ROOM, SURFACES, WALLS, type Finishes, type Room, type SurfaceKind } from '@cottage/core';
import { mkdir, writeFile } from 'node:fs/promises';

import { alphaOf, hex, mix, withAlpha } from '../src/colour.ts';
import { DIRECTIONS } from '../src/direction.ts';
import { FIXTURES, type FixtureDesign } from '../src/fixtures/designs.ts';
import { WallCanvas } from '../src/fixtures/wall-canvas.ts';
import { FURNITURE, type FurnitureDesign } from '../src/furniture/designs.ts';
import { drawSolid } from '../src/furniture/solid.ts';
import { HALF_TILE_HEIGHT, HALF_TILE_WIDTH, project, type ScreenPoint } from '../src/iso.ts';
import { MOTH_BODIES, type MothBodyName } from '../src/moth/bodies.ts';
import { drawMoth, drawMothShadow, MOTH_ANCHOR, MOTH_HEIGHT, MOTH_WIDTH } from '../src/moth/draw.ts';
import { MOTH_POSES } from '../src/moth/poses.ts';
import { PixelBuffer } from '../src/pixel-buffer.ts';
import { encodePng } from '../src/png.ts';
import { drawSwatch, FINISHES } from '../src/room/finishes.ts';
import { drawShell } from '../src/room/shell.ts';
import { WALL_HEIGHT } from '../src/room/walls.ts';
import { packSheet } from '../src/sheet.ts';

const SCALE = 3;
const FLOOR = [hex('#d1a874'), hex('#c99e6b')] as const;

const output = new URL('../../../previews/art/', import.meta.url);

/** Draws an image with its anchor on a point, blending what is translucent */
const place = (target: PixelBuffer, image: PixelBuffer, anchor: ScreenPoint, at: ScreenPoint): void => {
  for (let y = 0; y < image.height; y++) {
    for (let x = 0; x < image.width; x++) {
      const colour = image.get(x, y);
      const [px, py] = [at.x - anchor.x + x, at.y - anchor.y + y];

      if (colour) {
        target.set(px, py, mix(target.get(px, py), withAlpha(colour, 1), alphaOf(colour) / 255));
      }
    }
  }
};

type Cell = (target: PixelBuffer, corner: ScreenPoint) => void;

/** Saves a grid of drawings on a floor-coloured background, enlarged like the reference images */
const save = async (name: string, rows: Cell[][], width: number, height: number): Promise<void> => {
  const grid = new PixelBuffer(width * rows[0]!.length, height * rows.length);

  rows.forEach((cells, row) => cells.forEach((_, column) =>
    grid.rect(column * width, row * height, width, height, FLOOR[(row + column) % 2]!)));
  rows.forEach((cells, row) => cells.forEach((draw, column) => draw(grid, { x: column * width, y: row * height })));

  const { width: columns, height: lines, pixels, palette } = packSheet([{ name, image: grid, anchor: { x: 0, y: 0 } }]);
  const large = new Uint8Array(pixels.length * SCALE ** 2);

  for (let index = 0; index < large.length; index++) {
    const x = Math.floor((index % (columns * SCALE)) / SCALE);
    const y = Math.floor(index / (columns * SCALE) / SCALE);

    large[index] = pixels[y * columns + x]!;
  }

  const png = await encodePng({ width: columns * SCALE, height: lines * SCALE, pixels: large, palette });

  await writeFile(new URL(`${name}.png`, output), png);
};

/** Saves a sprite as it is, without trimming or enlarging it */
const saveSprite = async (name: string, image: PixelBuffer): Promise<void> => {
  const { palette, pixels, width, frames } = packSheet([{ name, image, anchor: { x: 0, y: 0 } }]);
  const { anchorX, anchorY, height } = frames[name]!;
  const whole = new Uint8Array(image.width * image.height);

  for (let y = 0; y < height; y++) {
    whole.set(pixels.subarray(y * width, (y + 1) * width), (y - anchorY) * image.width - anchorX);
  }

  const png = await encodePng({ width: image.width, height: image.height, pixels: whole, palette });

  await writeFile(new URL(`sprites/${name}.png`, output), png);
};

await mkdir(new URL('sprites/', output), { recursive: true });

for (const [body, { palette }] of Object.entries(MOTH_BODIES) as [MothBodyName, (typeof MOTH_BODIES)[MothBodyName]][]) {
  const held = body === 'pip' ? 'strawberry' : 'mug';

  await Promise.all(DIRECTIONS.map((direction, turn) =>
    saveSprite(`${body}-${direction}`, drawMoth({ body, palette, hat: null, held }, turn * 45))));

  const looks = [{ hat: null, held: null }, { hat: 'toadstool', held: 'mug' }] as const;

  for (const look of looks) {
    const rows = Object.values(MOTH_POSES).flat().map((pose) => DIRECTIONS.map((_, turn): Cell => (grid, corner) => {
      const at = { x: corner.x + MOTH_ANCHOR.x, y: corner.y + MOTH_ANCHOR.y };

      place(grid, drawMothShadow(body), MOTH_ANCHOR, at);
      place(grid, drawMoth({ body, palette, ...look }, turn * 45, pose), MOTH_ANCHOR, at);
    }));

    await save(`moth-${body}${look.hat ? '-dressed' : ''}`, rows, MOTH_WIDTH, MOTH_HEIGHT + 4);
  }
}

for (const [name, design] of Object.entries<FurnitureDesign>(FURNITURE)) {
  const { width, depth } = design.footprint;
  const cellWidth = (width + depth) * HALF_TILE_WIDTH + 24;
  const cellHeight = (width + depth) * HALF_TILE_HEIGHT + design.height + 24;

  const rows = Object.values(design.variants).map((tones) => ROTATIONS.map((rotation): Cell => (grid, corner) => {
    const { image, shadow } = drawSolid({ ...design, blocks: design.blocks(tones) }, rotation);
    const at = {
      x: corner.x + 12 + rotateFootprint(design.footprint, rotation).depth * HALF_TILE_WIDTH,
      y: corner.y + 12 + design.height
    };

    place(grid, shadow, shadow.origin, at);
    place(grid, image, image.origin, at);
  }));

  await save(`furniture-${name}`, rows, cellWidth, cellHeight);
}

const PLASTER = hex('#eedfbd');

for (const [name, design] of Object.entries<FixtureDesign>(FIXTURES)) {
  const cellWidth = (design.width + 1) * HALF_TILE_WIDTH + 24;

  const rows = Object.values(design.variants).map((tones) => WALLS.map((wall): Cell => (grid, corner) => {
    const canvas = new WallCanvas(wall, design.width);
    const at = {
      x: corner.x + (wall === 'left' ? cellWidth - 12 : 12),
      y: corner.y + WALL_HEIGHT + 4
    };

    canvas.face(0, design.width * HALF_TILE_WIDTH, 0, WALL_HEIGHT - 10, () => PLASTER);
    design.draw(canvas, tones);
    place(grid, canvas.image, canvas.image.origin, at);
  }));

  await save(`fixture-${name}`, rows, cellWidth, WALL_HEIGHT + (design.width + 1) * HALF_TILE_HEIGHT + 12);
}

/** Every finish of one kind, one row per type */
for (const kind of Object.keys(FINISHES) as SurfaceKind[]) {
  const types = Object.entries<{ variants: object }>(FINISHES[kind]);
  const columns = Math.max(...types.map(([, { variants }]) => Object.keys(variants).length));

  const rows = types.map(([type, { variants }]) => Array.from({ length: columns }, (_, index): Cell => (grid, corner) => {
    const variant = Object.keys(variants)[index];

    if (variant) {
      grid.blit(drawSwatch(kind, { type, variant }, 84, kind === 'panels' ? 25 : 42), corner.x + 4, corner.y + 4);
    }
  }));

  await save(`finish-${kind}`, rows, 92, 50);
}

/** Draws a room with its fixtures and furniture, but without moths. Whatever stands on a table is left out. */
const drawRoom = ({ size, finishes, items }: Room): Cell => (grid, corner) => {
  const fixtures = items.filter(isOnWall).map(({ type, wall, start }) => {
    const { kind, width, glass = null } = (FIXTURES as Record<string, FixtureDesign>)[type]!;

    return { kind, wall, start, width, glass };
  });
  const shell = drawShell({ size, finishes, fixtures });
  const origin = { x: corner.x + 8 + shell.origin.x, y: corner.y + 8 + shell.origin.y };

  const at = (x: number, y: number): ScreenPoint => {
    const point = project(x, y);

    return { x: origin.x + point.x, y: origin.y + point.y };
  };

  place(grid, shell, shell.origin, origin);

  for (const item of items) {
    if (isOnWall(item)) {
      const design = (FIXTURES as Record<string, FixtureDesign>)[item.type]!;
      const canvas = new WallCanvas(item.wall, design.width);

      design.draw(canvas, design.variants[item.variant]!);
      place(grid, canvas.image, canvas.image.origin, item.wall === 'left' ? at(0, item.start) : at(item.start, 0));
    } else if (item.on === undefined) {
      const design = (FURNITURE as Record<string, FurnitureDesign>)[item.type]!;
      const { image, shadow } = drawSolid({ ...design, blocks: design.blocks(design.variants[item.variant]!) }, item.rotation);

      place(grid, shadow, shadow.origin, at(item.x, item.y));
      place(grid, image, image.origin, at(item.x, item.y));
    }
  }
};

const paintedWith = (finishes: Partial<Finishes>, items: Room['items'] = STARTER_ROOM.items): Room =>
  ({ ...STARTER_ROOM, finishes: { ...STARTER_ROOM.finishes, ...finishes }, items });

/** The same finish on both walls */
const both = (surface: 'Wall' | 'Panels', type: string, variant: string): Partial<Finishes> =>
  Object.fromEntries((Object.keys(SURFACES)).filter((name) => name.endsWith(surface)).map((name) => [name, { type, variant }]));

const ROOMS: Readonly<Record<string, Room>> = {
  starter: STARTER_ROOM,
  meadow: paintedWith({ ...both('Wall', 'wallpaper', 'meadow'), ...both('Panels', 'wainscot', 'cream'), floor: { type: 'tiles', variant: 'terracotta' } }, [
    { id: 'a', type: 'wide-window', variant: 'cream', wall: 'left', start: 0 },
    { id: 'b', type: 'landscape', variant: 'oak', wall: 'left', start: 4 },
    { id: 'c', type: 'door', variant: 'sage', wall: 'right', start: 0 },
    { id: 'd', type: 'round-window', variant: 'cream', wall: 'right', start: 4 },
    { id: 'e', type: 'wreath', variant: 'orange', wall: 'right', start: 7 }
  ]),
  dusk: paintedWith({ ...both('Wall', 'plaster', 'dusk'), ...both('Panels', 'panelling', 'oak'), floor: { type: 'floorboards', variant: 'walnut' } }, [
    { id: 'a', type: 'door', variant: 'dusk', wall: 'left', start: 3 },
    { id: 'b', type: 'portrait', variant: 'barn', wall: 'left', start: 1 },
    { id: 'c', type: 'window', variant: 'sage', wall: 'right', start: 1 },
    { id: 'd', type: 'window', variant: 'sage', wall: 'right', start: 3 }
  ]),
  russet: paintedWith({ ...both('Wall', 'plaster', 'russet'), ...both('Panels', 'wainscot', 'dusk'), floor: { type: 'chequer', variant: 'sage' } }, [
    { id: 'a', type: 'wide-window', variant: 'oak', wall: 'right', start: 1 },
    { id: 'b', type: 'door', variant: 'oak', wall: 'right', start: 6 }
  ])
};

for (const [name, room] of Object.entries(ROOMS)) {
  await save(`room-${name}`, [[drawRoom(room)]], 480, 372);
}
