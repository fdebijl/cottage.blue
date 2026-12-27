import { bigint, pgTable, text, timestamp } from 'drizzle-orm/pg-core';

export const jetstreamCursors = pgTable('jetstream_cursors', {
  consumer: text().primaryKey(),
  cursor: bigint({ mode: 'bigint' }).notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
});
