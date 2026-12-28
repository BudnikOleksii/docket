import { integer, pgTable, primaryKey, text, timestamp } from 'drizzle-orm/pg-core';

/**
 * What the owner has looked at. No reference to `repository` or `item_snapshot`: a mark outlives a
 * repository that leaves the list and what was read of it.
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
