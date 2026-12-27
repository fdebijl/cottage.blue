import { eq } from 'drizzle-orm';

import type { Database } from './client.ts';
import { jetstreamCursors } from './schema.ts';

export const getCursor = async (db: Database, consumer: string): Promise<bigint | undefined> => {
  const [row] = await db.select().from(jetstreamCursors).where(eq(jetstreamCursors.consumer, consumer));

  return row?.cursor;
};
