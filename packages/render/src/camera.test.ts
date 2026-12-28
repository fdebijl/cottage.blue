import { describe, expect, it } from 'vitest';

import { Camera, chooseView, fitScale, toScreenPixels } from './camera.ts';

const ROOM_6 = { width: 348, height: 292 };
const ROOM_8 = { width: 460, height: 348 };
const ROOM_10 = { width: 572, height: 404 };

describe('fitScale', () => {
  // The table in gap 1
  it.each([
    ['phone, 390pt at 3×', { width: 1170, height: 2532 }, [3, 2, 2]],
    ['phone, 360pt at 3×', { width: 1080, height: 2340 }, [3, 2, 1]],
    ['phone, 414pt at 2×', { width: 828, height: 1792 }, [2, 1, 1]],
    ['1080p browser window', { width: 1920, height: 950 }, [3, 2, 2]]
  ])('fits rooms on a %s', (_, viewport, scales) => {
    expect([ROOM_6, ROOM_8, ROOM_10].map((room) => fitScale(viewport, room))).toEqual(scales);
  });

  it('never goes below one', () => {
    expect(fitScale({ width: 100, height: 100 }, ROOM_8)).toBe(1);
  });
});

describe('toScreenPixels', () => {
  it('trusts the browser about rounding, but not if it forgot the pixel ratio', () => {
    expect(toScreenPixels(411.4, 2.625, 1079)).toBe(1079);
    expect(toScreenPixels(390, 3, 390)).toBe(1170);
    expect(toScreenPixels(390, 3)).toBe(1170);
  });
});

describe('chooseView', () => {
  const phone = { width: 1170, height: 2532 };

  it('shows the whole room on a desktop, and follows on a phone in portrait', () => {
    expect(chooseView({ width: 1920, height: 950 }, ROOM_8, 1, 'auto')).toEqual({ scale: 2, isFollowing: false });
    expect(chooseView({ width: 2880, height: 1700 }, ROOM_8, 2, 'auto')).toEqual({ scale: 4, isFollowing: false });
    expect(chooseView(phone, ROOM_8, 3, 'auto')).toEqual({ scale: 4, isFollowing: true });
  });

  it('shows the whole room on a phone in landscape', () => {
    expect(chooseView({ width: 2532, height: 1170 }, ROOM_8, 3, 'auto')).toEqual({ scale: 3, isFollowing: false });
  });

  it('can be told which of the two to use', () => {
    expect(chooseView(phone, ROOM_8, 3, 'room')).toEqual({ scale: 2, isFollowing: false });
    expect(chooseView({ width: 1920, height: 950 }, ROOM_8, 1, 'follow').scale).toBeGreaterThan(2);
  });

  it.each([1, 1.25, 1.5, 2, 2.625, 3, 3.5])('uses whole scales on a screen with ratio %d', (pixelRatio) => {
    for (const mode of ['auto', 'room', 'follow'] as const) {
      const viewport = { width: Math.round(393 * pixelRatio), height: Math.round(852 * pixelRatio) };

      expect(chooseView(viewport, ROOM_8, pixelRatio, mode).scale % 1).toBe(0);
    }
  });
});

describe('Camera', () => {
  const room = { x: -230, y: -110, ...ROOM_8 };

  const onPhone = (): Camera => {
    const camera = new Camera();

    camera.setRoom(room);
    camera.resize({ width: 1170, height: 2532 }, 3);

    return camera;
  };

  it('centres the room if all of it fits', () => {
    const camera = new Camera();

    camera.setRoom(room);
    camera.resize({ width: 1920, height: 950 }, 1);

    expect(camera.toNative({ x: 960, y: 475 })).toEqual({ x: 0, y: 64 });
  });

  it('converts a point on the screen to the same native pixel, wherever it scrolled to', () => {
    const camera = onPhone();

    camera.update({ x: 100, y: 100 }, 1);

    const { scale, offset } = camera;

    expect(camera.toNative({ x: offset.x + 37 * scale, y: offset.y + 12 * scale })).toEqual({ x: 37, y: 12 });
  });

  it('follows sideways on a tall phone, while the room stays centred from top to bottom', () => {
    const camera = onPhone();

    camera.update({ x: 0, y: 0 }, 1);

    const { offset } = camera;

    camera.update({ x: 40, y: 100 }, 10);

    expect(camera.offset.x).toBe(offset.x - 40 * camera.scale);
    expect(camera.offset.y).toBe(offset.y);
  });

  it('does not scroll far past the edge of the room', () => {
    const camera = onPhone();

    camera.update({ x: 5000, y: 0 }, 1);

    expect(camera.toNative({ x: 1170, y: 0 }).x).toBeCloseTo(room.x + room.width + 12);
  });

  it('keeps a moth that walks at a steady pace in place on the screen', () => {
    const camera = onPhone();
    const seen = new Set<number>();

    for (let frame = 0; frame < 120; frame++) {
      const x = -60 + frame * 1.17;

      camera.update({ x, y: 0 }, 1 / 60);

      if (frame > 90) {
        seen.add(camera.offset.x + Math.round(x) * camera.scale);
      }
    }

    expect(Math.max(...seen) - Math.min(...seen)).toBeLessThanOrEqual(1);
  });

  it('stays where it was dragged until the moth moves', () => {
    const camera = onPhone();

    camera.update({ x: 0, y: 0 }, 1);

    const { x } = camera.offset;

    camera.pan(-80, 0);
    camera.update({ x: 0, y: 0 }, 1);
    expect(camera.offset.x).toBe(x - 80);

    camera.setMode('auto');
    expect(camera.offset.x).toBe(x - 80);

    camera.update({ x: 1, y: 0 }, 10);
    expect(camera.offset.x).toBe(x - camera.scale);
  });

  it('cannot be dragged when the whole room is visible', () => {
    const camera = onPhone();

    camera.setMode('room');

    const before = camera.offset;

    camera.pan(50, 50);
    expect(camera.offset).toEqual(before);
  });

  it('can still reach every corner if the window is narrower than the room', () => {
    const camera = new Camera();

    camera.setRoom(room);
    camera.resize({ width: 700, height: 700 }, 1, { right: 343, bottom: 0 });
    expect(camera.scale).toBe(1);

    camera.pan(-1000, 0);
    expect(camera.toNative({ x: 357, y: 0 }).x).toBeCloseTo(room.x + room.width + 12);
    camera.pan(1000, 0);
    expect(camera.toNative({ x: 0, y: 0 }).x).toBeCloseTo(room.x - 12);
  });

  it('brings a point into view that was scrolled away', () => {
    const camera = onPhone();

    camera.update({ x: -200, y: 0 }, 1);
    camera.lookAt({ x: 60, y: 0 });

    expect(camera.toNative({ x: 1170 / 2, y: 0 }).x).toBeCloseTo(60, 0);
  });

  it('keeps the room out of the space that a panel covers', () => {
    const camera = new Camera();

    camera.setRoom(room);
    camera.resize({ width: 1920, height: 950 }, 1, { right: 360, bottom: 0 });

    expect(camera.toNative({ x: (1920 - 360) / 2, y: 475 })).toEqual({ x: 0, y: 64 });
  });

  it('stays put without anything to follow, and glides back afterwards', () => {
    const camera = onPhone();

    camera.update({ x: 0, y: 0 }, 1);

    const before = camera.offset;

    camera.update(null, 1);
    camera.update(null, 1);
    expect(camera.offset).toEqual(before);

    camera.pan(-60, 0);
    camera.update(null, 1);
    expect(camera.offset.x).toBe(before.x - 60);

    camera.update({ x: 0, y: 0 }, 0.01);
    expect(camera.offset.x).toBeLessThan(before.x - 40);
    camera.update({ x: 0, y: 0 }, 10);
    expect(camera.offset).toEqual(before);
  });
});
