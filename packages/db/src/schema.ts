import { bigint, index, integer, jsonb, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

export const jetstreamCursors = pgTable('jetstream_cursors', {
  consumer: text().primaryKey(),
  cursor: bigint({ mode: 'bigint' }).notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
});

export const cottages = pgTable('cottages', {
  id: text().primaryKey(),
  /** SHA-256 of the key that makes someone the owner. The key itself only exists in their browser. */
  ownerKeyHash: text('owner_key_hash').notNull(),
  /** A draft: the last version of the live room. Check it before use. */
  room: jsonb().notNull(),
  visitorLimit: integer('visitor_limit').notNull().default(10),
  /** Goes up with every save, so that two servers cannot overwrite each other's work unnoticed */
  revision: integer().notNull().default(0),
  /** Whoever saved it last, so that they recognise a save of their own that they never got an answer to */
  writer: text(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
});

/**
 * What people said, for admins only: nothing in the game may show it. Deleted after 30 days. There is no foreign key,
 * because deleting a cottage should not delete the evidence of what happened there.
 */
export const chatMessages = pgTable('chat_messages', {
  id: uuid().primaryKey(),
  cottageId: text('cottage_id').notNull(),
  /** Tells visitors with the same name apart, for as long as they stay */
  visitor: text().notNull(),
  role: text({ enum: ['owner', 'guest'] }).notNull(),
  name: text().notNull(),
  text: text().notNull(),
  saidAt: timestamp('said_at', { withTimezone: true }).notNull()
}, (table) => [
  index().on(table.cottageId, table.saidAt),
  index().on(table.saidAt)
]);
