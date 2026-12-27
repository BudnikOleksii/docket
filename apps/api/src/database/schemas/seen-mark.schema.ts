import { integer, pgTable, primaryKey, text, timestamp } from 'drizzle-orm/pg-core';

/**
 * What the owner has looked at. No reference to `repository` or `item_snapshot`: they are a cache,
 * and a delete there would take the marks along.
 */
export const seenMarkTable = pgTable(
  'seen_mark',
  {
    /** Owner and name are in lower case, because GitHub does not tell names apart by their case. */
    owner: text('owner').notNull(),
    name: text('name').notNull(),
    number: integer('number').notNull(),
    itemKey: text('item_key').notNull(),
    markedAt: timestamp('marked_at', { withTimezone: true }).notNull(),
  },
  (table) => [primaryKey({ columns: [table.owner, table.name, table.number, table.itemKey] })],
);
