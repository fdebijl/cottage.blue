import { describe, expect, it } from 'vitest';

import { coveredTiles, facingStep, rotateFootprint, rotatePoint, ROTATIONS } from './rotation.ts';

const SOFA = { width: 2, depth: 1 };

describe('rotation', () => {
  it('swaps the sides of a footprint on every quarter turn', () => {
    expect(ROTATIONS.map((rotation) => rotateFootprint(SOFA, rotation).width)).toEqual([2, 1, 2, 1]);
  });

  it('keeps every point inside the rotated footprint', () => {
    for (const rotation of ROTATIONS) {
      const { width, depth } = rotateFootprint(SOFA, rotation);
      const { x, y } = rotatePoint(SOFA, { x: 1.75, y: 0.9 }, rotation);

      expect(x > 0 && x < width && y > 0 && y < depth).toBe(true);
    }
  });

  it('turns the front of an object along with its facing', () => {
    for (const rotation of ROTATIONS) {
      const middle = rotatePoint(SOFA, { x: 1, y: 0.5 }, rotation);
      const front = rotatePoint(SOFA, { x: 1, y: 1 }, rotation);
      const step = facingStep(rotation);

      expect([Math.sign(front.x - middle.x) + 0, Math.sign(front.y - middle.y) + 0]).toEqual([step.x, step.y]);
    }
  });

  it('is back where it started after four quarter turns', () => {
    let point = { x: 0.25, y: 0.75 };
    let size = SOFA;

    for (let turn = 0; turn < 4; turn++) {
      point = rotatePoint(size, point, 1);
      size = rotateFootprint(size, 1);
    }

    expect(point).toEqual({ x: 0.25, y: 0.75 });
  });
});

describe('coveredTiles', () => {
  it('follows the rotation', () => {
    expect(coveredTiles({ x: 3, y: 5 }, SOFA, 0)).toEqual([{ x: 3, y: 5 }, { x: 4, y: 5 }]);
    expect(coveredTiles({ x: 3, y: 5 }, SOFA, 3)).toEqual([{ x: 3, y: 5 }, { x: 3, y: 6 }]);
  });
});
