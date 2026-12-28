import type { Room } from './room.ts';

/** What a player owns, counted by type. Colours do not count separately. */
export interface Inventory {
  /** Infinity for something that never runs out. One of a finish is enough for every wall. */
  countOf: (type: string) => number;
}

/** Stands in for a real inventory until there is an economy */
export const OWNS_EVERYTHING: Inventory = { countOf: () => Infinity };

export const countPlaced = ({ items }: Room, type: string): number =>
  items.filter((item) => item.type === type).length;
