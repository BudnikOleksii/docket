import { integer, jsonb, pgTable, text, timestamp, unique } from 'drizzle-orm/pg-core';

import type { RepositoryFailureCode } from '@docket/config/src/repository/repository-failure-code';

export const repositoryTable = pgTable(
  'repository',
  {
    id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
    owner: text('owner').notNull(),
    name: text('name').notNull(),
    addedAt: timestamp('added_at', { withTimezone: true }).notNull().defaultNow(),
    answers: jsonb('answers').$type<unknown>(),
    readAt: timestamp('read_at', { withTimezone: true }),
    failureCode: text('failure_code').$type<RepositoryFailureCode>(),
    failedSince: timestamp('failed_since', { withTimezone: true }),
    limitEndsAt: timestamp('limit_ends_at', { withTimezone: true }),
  },
  (table) => [unique().on(table.owner, table.name)],
);
