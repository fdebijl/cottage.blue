/** Directions on the screen, each an eighth of a turn to the left of the one before for whoever faces that way */
export const DIRECTIONS = ['s', 'se', 'e', 'ne', 'n', 'nw', 'w', 'sw'] as const;

export type Direction = (typeof DIRECTIONS)[number];

/** Steps on the grid that look like each direction, in the order of `DIRECTIONS` */
const STEPS = [[1, 1], [1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0], [-1, 1], [0, 1]] as const;

/** The direction on the screen of a step on the grid. Both axes are -1, 0 or 1, and not both 0. */
export const directionOf = (step: { x: number; y: number }): Direction => {
  const index = STEPS.findIndex(([x, y]) => x === step.x && y === step.y);

  if (index < 0) {
    throw new Error(`Not a step on the grid: ${step.x},${step.y}`);
  }

  return DIRECTIONS[index]!;
};
