import { lt } from 'drizzle-orm';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';

import { chatMessages } from './schema.ts';

export type StoredMessage = typeof chatMessages.$inferSelect;

/** Can be called again with the same messages if it is not clear whether it worked */
export const saveMessages = async (db: PgDatabase<PgQueryResultHKT>, messages: readonly StoredMessage[]): Promise<void> => {
  await db.insert(chatMessages).values([...messages]).onConflictDoNothing();
};

export const deleteMessagesBefore = async (db: PgDatabase<PgQueryResultHKT>, time: Date): Promise<void> => {
  await db.delete(chatMessages).where(lt(chatMessages.saidAt, time));
};
