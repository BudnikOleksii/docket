import { sql } from 'drizzle-orm';
import { check, integer, pgTable, timestamp } from 'drizzle-orm/pg-core';

/** At most one row: an empty list does not say whether the first start was already. */
export const repositoryImportTable = pgTable(
  'repository_import',
  {
    id: integer('id').primaryKey().default(1),
    importedAt: timestamp('imported_at', { withTimezone: true }).notNull(),
  },
  (table) => [check('repository_import_one_row', sql`${table.id} = 1`)],
);
