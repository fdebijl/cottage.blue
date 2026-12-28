import { describe, expect, it } from 'vitest';

import type { Tile } from './grid.ts';
import { findPath } from './path.ts';

const parse = (rows: string[]) => {
  const find = (key: string): Tile => {
    const y = rows.findIndex((row) => row.includes(key));

    return { x: rows[y]!.indexOf(key), y };
  };

  return {
    size: { width: rows[0]!.length, depth: rows.length },
    from: find('A'),
    to: find('B'),
    isBlocked: ({ x, y }: Tile) => rows[y]?.[x] === '#'
  };
};

const pathIn = (rows: string[]) => {
  const { size, from, to, isBlocked } = parse(rows);

  return findPath(size, from, to, isBlocked);
};

describe('findPath', () => {
  it('walks straight and diagonally', () => {
    expect(pathIn([
      'A...',
      '....',
      '...B'
    ])).toHaveLength(3);
  });

  it('is empty when there is nowhere to go', () => {
    expect(findPath({ width: 2, depth: 2 }, { x: 1, y: 1 }, { x: 1, y: 1 }, () => false)).toEqual([]);
  });

  it('goes around furniture without cutting its corners', () => {
    expect(pathIn([
      'A#B',
      '...'
    ])).toEqual([{ x: 0, y: 1 }, { x: 1, y: 1 }, { x: 2, y: 1 }, { x: 2, y: 0 }]);
  });

  it('does not squeeze between two diagonal neighbours', () => {
    expect(pathIn([
      'A#',
      '#B'
    ])).toBeNull();
  });

  it('can leave a blocked tile, but not enter one', () => {
    const size = { width: 3, depth: 1 };
    const isBlocked = ({ x }: Tile) => x !== 1;

    expect(findPath(size, { x: 0, y: 0 }, { x: 1, y: 0 }, isBlocked)).toEqual([{ x: 1, y: 0 }]);
    expect(findPath(size, { x: 1, y: 0 }, { x: 2, y: 0 }, isBlocked)).toBeNull();
  });

  it('rejects tiles outside the room', () => {
    expect(findPath({ width: 2, depth: 2 }, { x: 0, y: 0 }, { x: 2, y: 0 }, () => false)).toBeNull();
    expect(findPath({ width: 2, depth: 2 }, { x: 0.5, y: 0 }, { x: 1, y: 0 }, () => false)).toBeNull();
  });
});
