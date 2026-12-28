import { integer, pgTable, primaryKey, text, timestamp } from 'drizzle-orm/pg-core';

/**
 * The issue that was created from a question or from a whole row. Not a column of `seen_mark`: a
 * row there is the mark, and it goes when the mark is taken back, but the number has to stay.
 */
export const createdIssueTable = pgTable(
  'created_issue',
  {
    /** Owner and name are in lower case, and nothing refers to the cache, as in `seen_mark`. */
    owner: text('owner').notNull(),
    name: text('name').notNull(),
    number: integer('number').notNull(),
    itemKey: text('item_key').notNull(),
    /** Not unique: recorded data counts from the start again after a restart. */
    issueNumber: integer('issue_number').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (table) => [primaryKey({ columns: [table.owner, table.name, table.number, table.itemKey] })],
);
