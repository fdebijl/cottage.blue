import { and, eq, or, sql } from 'drizzle-orm';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';

import { cottages } from './schema.ts';

type Queryable = PgDatabase<PgQueryResultHKT>;

export interface NewCottage {
  id: string;
  ownerKeyHash: string;
  room: unknown;
}

export interface StoredCottage extends NewCottage {
  visitorLimit: number;
  revision: number;
}

export interface SavedCottage {
  room: unknown;
  visitorLimit: number;
  /** The last one that the writer knows */
  revision: number;
  /** A name that nobody else uses */
  writer: string;
}

export const createCottage = async (db: Queryable, { id, ownerKeyHash, room }: NewCottage): Promise<void> => {
  await db.insert(cottages).values({ id, ownerKeyHash, room });
};

export const findCottage = async (db: Queryable, id: string): Promise<StoredCottage | undefined> => {
  const { ownerKeyHash, room, visitorLimit, revision } = cottages;
  const [row] = await db.select({ id: cottages.id, ownerKeyHash, room, visitorLimit, revision }).from(cottages).where(eq(cottages.id, id));

  return row;
};

/**
 * Saves a cottage if it still has the revision that the writer knows, or if it was last saved by the same writer.
 * Returns the new revision, or null if someone else was first.
 */
export const saveCottage = async (
  db: Queryable,
  id: string,
  { room, visitorLimit, revision, writer }: SavedCottage
): Promise<number | null> => {
  const [saved] = await db
    .update(cottages)
    .set({ room, visitorLimit, writer, revision: sql`${cottages.revision} + 1`, updatedAt: new Date() })
    .where(and(eq(cottages.id, id), or(eq(cottages.revision, revision), eq(cottages.writer, writer))))
    .returning({ revision: cottages.revision });

  return saved?.revision ?? null;
};
