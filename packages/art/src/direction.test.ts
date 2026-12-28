import { facingStep, ROTATIONS } from '@cottage/core';
import { describe, expect, it } from 'vitest';

import { directionOf } from './direction.ts';
import { project } from './iso.ts';

describe('directionOf', () => {
  it('points the same way as the projected step', () => {
    for (const x of [-1, 0, 1]) {
      for (const y of [-1, 0, 1]) {
        if (x || y) {
          const { x: right, y: down } = project(x, y);
          const expected = `${down < 0 ? 'n' : down > 0 ? 's' : ''}${right < 0 ? 'w' : right > 0 ? 'e' : ''}`;

          expect(directionOf({ x, y })).toBe(expected);
        }
      }
    }
  });

  it('turns clockwise on the screen with the rotation of furniture', () => {
    expect(ROTATIONS.map((rotation) => directionOf(facingStep(rotation)))).toEqual(['sw', 'nw', 'ne', 'se']);
  });
});
