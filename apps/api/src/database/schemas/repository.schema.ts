import { isNotNull, sql } from 'drizzle-orm';
import {
  bigint,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

import type { RepositoryFailureCode } from '@docket/config/src/repository/repository-failure-code';

/** The list of Docket, and what is stored of repositories that are not in it any more. */
export const repositoryTable = pgTable(
  'repository',
  {
    id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
    owner: text('owner').notNull(),
    name: text('name').notNull(),
    addedAt: timestamp('added_at', { withTimezone: true }).notNull().defaultNow(),
    /** Null when it is not in the list. No two entries have the same time: it is their order. */
    listedAt: timestamp('listed_at', { withTimezone: true }),
    /** What GitHub calls it for good, whatever its name is; null until it is known. */
    gitHubId: bigint('github_id', { mode: 'number' }),
    answers: jsonb('answers').$type<unknown>(),
    readAt: timestamp('read_at', { withTimezone: true }),
    failureCode: text('failure_code').$type<RepositoryFailureCode>(),
    failedSince: timestamp('failed_since', { withTimezone: true }),
    limitEndsAt: timestamp('limit_ends_at', { withTimezone: true }),
  },
  (table) => [
    unique().on(table.owner, table.name),
    uniqueIndex('repository_listed_name_index')
      .on(sql`lower(${table.owner})`, sql`lower(${table.name})`)
      .where(isNotNull(table.listedAt)),
    uniqueIndex('repository_listed_github_id_index')
      .on(table.gitHubId)
      .where(isNotNull(table.listedAt)),
  ],
);
