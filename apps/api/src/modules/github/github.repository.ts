import type { z } from 'zod';

import { Inject, Injectable } from '@nestjs/common';
import { and, eq, lte, notInArray, sql } from 'drizzle-orm';

import type { RepositoryFailureCode } from '@docket/config/src/repository/repository-failure-code';

import type { Database } from '../../database/database.types';
import type { ItemAnswers, RepositoryAnswers } from './stored-answer.schema';

import { DRIZZLE } from '../../database/database.constants';
import { itemSnapshotTable } from '../../database/schemas/item-snapshot.schema';
import { repositoryTable } from '../../database/schemas/repository.schema';
import { itemAnswersSchema, repositoryAnswersSchema } from './stored-answer.schema';

export interface StoredItem {
  number: number;
  /** Null for an issue. */
  headSha: string | null;
  updatedAt: Date;
  /** Null for an open item. */
  mergedAt: Date | null;
  readAt: Date;
  answers: ItemAnswers;
}

export interface StoredFailure {
  code: RepositoryFailureCode;
  since: Date;
  limitEndsAt: Date | null;
}

export interface StoredRepository {
  id: number;
  readAt: Date | null;
  failure: StoredFailure | null;
  answers: RepositoryAnswers | undefined;
  itemList: StoredItem[];
}

interface RepositoryKey {
  owner: string;
  name: string;
}

interface SaveReadingOptions {
  repositoryId: number;
  readAt: Date;
  answers: RepositoryAnswers;
  changedItemList: readonly StoredItem[];
  numberList: number[];
}

interface SaveFailureOptions {
  repositoryId: number;
  code: RepositoryFailureCode;
  failedAt: Date;
  limitEndsAt: Date | null;
}

type ItemWriter = Pick<Database, 'insert'>;
type RepositoryRow = typeof repositoryTable.$inferSelect;
type ItemRow = typeof itemSnapshotTable.$inferSelect;

const parseAnswers = <T>(schema: z.ZodType<T>, answers: unknown): T | undefined =>
  schema.safeParse(answers).data;

const getFailure = ({
  failureCode,
  failedSince,
  limitEndsAt,
}: RepositoryRow): StoredFailure | null =>
  failureCode === null || failedSince === null
    ? null
    : { code: failureCode, since: failedSince, limitEndsAt };

/** What no longer fits the schema counts as not stored, so the repository is read again. */
const prepareStoredRepository = (
  row: RepositoryRow,
  itemRowList: readonly ItemRow[],
): StoredRepository => {
  const answers = parseAnswers(repositoryAnswersSchema, row.answers);
  const itemList = itemRowList.flatMap((itemRow) => {
    const itemAnswers = parseAnswers(itemAnswersSchema, itemRow.answers);

    return itemAnswers === undefined ? [] : [{ ...itemRow, answers: itemAnswers }];
  });
  const isComplete = answers !== undefined && itemList.length === itemRowList.length;

  return {
    id: row.id,
    readAt: isComplete ? row.readAt : null,
    failure: getFailure(row),
    answers,
    itemList,
  };
};

/**
 * A reading of the queue and an approval may run at the same time, so an item is replaced only by a
 * reading that did not begin earlier. The other one would put old labels back.
 */
const saveItemList = async (
  database: ItemWriter,
  repositoryId: number,
  itemList: readonly StoredItem[],
): Promise<void> => {
  await database
    .insert(itemSnapshotTable)
    .values(itemList.map((item) => ({ ...item, repositoryId })))
    .onConflictDoUpdate({
      target: [itemSnapshotTable.repositoryId, itemSnapshotTable.number],
      set: {
        headSha: sql`excluded.head_sha`,
        updatedAt: sql`excluded.updated_at`,
        mergedAt: sql`excluded.merged_at`,
        readAt: sql`excluded.read_at`,
        answers: sql`excluded.answers`,
      },
      setWhere: lte(itemSnapshotTable.readAt, sql`excluded.read_at`),
    });
};

@Injectable()
export class GitHubRepository {
  constructor(@Inject(DRIZZLE) private readonly database: Database) {}

  async findOrCreate({ owner, name }: RepositoryKey): Promise<StoredRepository> {
    await this.database.insert(repositoryTable).values({ owner, name }).onConflictDoNothing();

    return this.database.transaction(
      async (transaction) => {
        const [row] = await transaction
          .select()
          .from(repositoryTable)
          .where(and(eq(repositoryTable.owner, owner), eq(repositoryTable.name, name)));

        if (row === undefined) {
          throw new Error(`The repository ${owner}/${name} is not stored`);
        }

        const itemRowList = await transaction
          .select()
          .from(itemSnapshotTable)
          .where(eq(itemSnapshotTable.repositoryId, row.id))
          .orderBy(itemSnapshotTable.number);

        return prepareStoredRepository(row, itemRowList);
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    );
  }

  async saveReading({
    repositoryId,
    readAt,
    answers,
    changedItemList,
    numberList,
  }: SaveReadingOptions): Promise<void> {
    await this.database.transaction(async (transaction) => {
      await transaction
        .update(repositoryTable)
        .set({ answers, readAt, failureCode: null, failedSince: null, limitEndsAt: null })
        .where(eq(repositoryTable.id, repositoryId));
      await transaction
        .delete(itemSnapshotTable)
        .where(
          and(
            eq(itemSnapshotTable.repositoryId, repositoryId),
            notInArray(itemSnapshotTable.number, numberList),
          ),
        );

      if (changedItemList.length > 0) {
        await saveItemList(transaction, repositoryId, changedItemList);
      }
    });
  }

  async saveItem(repositoryId: number, item: StoredItem): Promise<void> {
    await saveItemList(this.database, repositoryId, [item]);
  }

  /** The time of the first failure stays while the code stays. */
  async saveFailure({
    repositoryId,
    code,
    failedAt,
    limitEndsAt,
  }: SaveFailureOptions): Promise<void> {
    await this.database
      .update(repositoryTable)
      .set({
        failureCode: code,
        failedSince: sql`case when ${repositoryTable.failureCode} = ${code} then ${repositoryTable.failedSince} else ${failedAt.toISOString()}::timestamptz end`,
        limitEndsAt,
      })
      .where(eq(repositoryTable.id, repositoryId));
  }
}
