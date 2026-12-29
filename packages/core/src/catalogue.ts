import type { Footprint } from './rotation.ts';

/** Something that comes in several colours, by name. The first one is the default. */
export interface Coloured {
  variants: Readonly<Record<string, unknown>>;
}

/** A place for one moth to sit. The position is in tiles, on furniture that is not rotated. */
export interface SeatType {
  x: number;
  y: number;
  /** Height in native pixels */
  z: number;
}

/** Stands on the floor, or on other furniture if it is small */
export interface FurnitureType extends Coloured {
  footprint: Footprint;
  /** Height of a top that can hold small furniture, or null if nothing can stand on it */
  surface: number | null;
  isSmall: boolean;
  seats: readonly SeatType[];
}

export type FixtureKind = 'window' | 'door' | 'hanging';

/** Belongs on a wall */
export interface FixtureType extends Coloured {
  kind: FixtureKind;
  /** The number of tiles it covers along the wall */
  width: number;
}

export type SurfaceKind = 'floor' | 'wall' | 'panels';

/** Everything that can be in a room. Type names are unique across all of it, because the inventory counts by type. */
export interface Catalogue {
  furniture: Readonly<Record<string, FurnitureType>>;
  fixtures: Readonly<Record<string, FixtureType>>;
  finishes: Readonly<Record<SurfaceKind, Readonly<Record<string, Coloured>>>>;
}

/** Finds an entry by a name that may come from anywhere, so neither `constructor` nor `['sofa']` is mistaken for one */
export const lookUp = <T>(entries: Readonly<Record<string, T>>, name: string): T | undefined =>
  (typeof name === 'string' && Object.hasOwn(entries, name) ? entries[name] : undefined);

export const hasVariant = ({ variants }: Coloured, name: string): boolean =>
  typeof name === 'string' && Object.hasOwn(variants, name);

export const defaultVariant = ({ variants }: Coloured): string => Object.keys(variants)[0]!;
