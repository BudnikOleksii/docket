import { integer, jsonb, pgTable, primaryKey, text, timestamp } from 'drizzle-orm/pg-core';

import { repositoryTable } from './repository.schema';

export const itemSnapshotTable = pgTable(
  'item_snapshot',
  {
    repositoryId: integer('repository_id')
      .notNull()
      .references(() => repositoryTable.id, { onDelete: 'cascade' }),
    number: integer('number').notNull(),
    headSha: text('head_sha').notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
    mergedAt: timestamp('merged_at', { withTimezone: true }).notNull(),
    readAt: timestamp('read_at', { withTimezone: true }).notNull(),
    answers: jsonb('answers').$type<unknown>().notNull(),
  },
  (table) => [primaryKey({ columns: [table.repositoryId, table.number] })],
);
