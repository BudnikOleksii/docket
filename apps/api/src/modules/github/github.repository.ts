import type { SQL } from 'drizzle-orm';
import type { z } from 'zod';

import { Inject, Injectable } from '@nestjs/common';
import { and, eq, inArray, isNotNull, isNull, lte, notInArray, or, sql } from 'drizzle-orm';

import type { RepositoryFailureCode } from '@docket/config/src/repository/repository-failure-code';
import type { RepositoryName } from '@docket/config/src/repository/repository-name';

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

/** One row of the table without what GitHub answered. */
export interface RepositoryEntry extends RepositoryName {
  id: number;
  /** Null when it is not known yet. */
  gitHubId: number | null;
  /** Null when it is not in the list. */
  listedAt: Date | null;
  readAt: Date | null;
  failure: StoredFailure | null;
}

export interface StoredRepository extends RepositoryEntry {
  answers: RepositoryAnswers | undefined;
  itemList: StoredItem[];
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
type EntryRow = Omit<RepositoryRow, 'addedAt' | 'answers'>;
type ItemRow = typeof itemSnapshotTable.$inferSelect;

const parseAnswers = <T>(schema: z.ZodType<T>, answers: unknown): T | undefined =>
  schema.safeParse(answers).data;

/** The columns of a repository that works. */
export const NO_FAILURE = { failureCode: null, failedSince: null, limitEndsAt: null };

export const checkHasName = ({ owner, name }: RepositoryName) =>
  and(
    eq(sql`lower(${repositoryTable.owner})`, owner.toLowerCase()),
    eq(sql`lower(${repositoryTable.name})`, name.toLowerCase()),
  );

export const prepareEntry = ({
  failureCode,
  failedSince,
  limitEndsAt,
  ...entry
}: EntryRow): RepositoryEntry => ({
  ...entry,
  failure:
    failureCode === null || failedSince === null
      ? null
      : { code: failureCode, since: failedSince, limitEndsAt },
});

/** What no longer fits the schema counts as not stored, so the repository is read again. */
const prepareStoredRepository = (
  { answers: storedAnswers, addedAt: _addedAt, ...row }: RepositoryRow,
  itemRowList: readonly ItemRow[],
): StoredRepository => {
  const answers = parseAnswers(repositoryAnswersSchema, storedAnswers);
  const itemList = itemRowList.flatMap((itemRow) => {
    const itemAnswers = parseAnswers(itemAnswersSchema, itemRow.answers);

    return itemAnswers === undefined ? [] : [{ ...itemRow, answers: itemAnswers }];
  });
  const isComplete = answers !== undefined && itemList.length === itemRowList.length;

  return {
    ...prepareEntry(row),
    readAt: isComplete ? row.readAt : null,
    answers,
    itemList,
  };
};

/**
 * A reading of the queue and an approval may run at the same time, so an item is replaced only by a
 * reading that did not begin earlier. The other one would put old labels back.
 */
export const saveItemList = async (
  database: ItemWriter,
  repositoryId: number,
  itemList: readonly StoredItem[],
): Promise<void> => {
  if (itemList.length === 0) {
    return;
  }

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

const isListed = isNotNull(repositoryTable.listedAt);

/** What ends after a removal, or after a newer reading, must change nothing. */
const checkMayBeReplaced = (repositoryId: number, readAt: Date) =>
  and(
    eq(repositoryTable.id, repositoryId),
    isListed,
    or(isNull(repositoryTable.readAt), lte(repositoryTable.readAt, readAt)),
  );

@Injectable()
export class GitHubRepository {
  constructor(@Inject(DRIZZLE) private readonly database: Database) {}

  /** Everything that is in the list at one moment, in its order. */
  async findListed(): Promise<StoredRepository[]> {
    return this.find(isListed);
  }

  /** In any letter case. Gives nothing for a repository that is not in the list. */
  async findListedByName(key: RepositoryName): Promise<StoredRepository | undefined> {
    const [repository] = await this.find(and(isListed, checkHasName(key)));

    return repository;
  }

  /** Also when it was removed from the list since then. */
  async findById(repositoryId: number): Promise<StoredRepository> {
    const [repository] = await this.find(eq(repositoryTable.id, repositoryId));

    if (repository === undefined) {
      throw new Error(`The repository ${repositoryId} is not stored`);
    }

    return repository;
  }

  async saveReading({
    repositoryId,
    readAt,
    answers,
    changedItemList,
    numberList,
  }: SaveReadingOptions): Promise<void> {
    await this.database.transaction(async (transaction) => {
      const changedList = await transaction
        .update(repositoryTable)
        .set({ answers, readAt, ...NO_FAILURE })
        .where(checkMayBeReplaced(repositoryId, readAt))
        .returning({ id: repositoryTable.id });

      if (changedList.length === 0) {
        return;
      }

      await transaction
        .delete(itemSnapshotTable)
        .where(
          and(
            eq(itemSnapshotTable.repositoryId, repositoryId),
            notInArray(itemSnapshotTable.number, numberList),
          ),
        );
      await saveItemList(transaction, repositoryId, changedItemList);
    });
  }

  /** Nothing is stored for a repository that was removed from the list. */
  async saveItem(repositoryId: number, item: StoredItem): Promise<void> {
    await this.database.transaction(async (transaction) => {
      const listedRowList = await transaction
        .select({ id: repositoryTable.id })
        .from(repositoryTable)
        .where(and(eq(repositoryTable.id, repositoryId), isListed))
        .for('update');

      if (listedRowList.length > 0) {
        await saveItemList(transaction, repositoryId, [item]);
      }
    });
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
      .where(checkMayBeReplaced(repositoryId, failedAt));
  }

  private async find(condition: SQL | undefined): Promise<StoredRepository[]> {
    return this.database.transaction(
      async (transaction) => {
        const rowList = await transaction
          .select()
          .from(repositoryTable)
          .where(condition)
          .orderBy(repositoryTable.listedAt, repositoryTable.id);
        const itemRowList = await transaction
          .select()
          .from(itemSnapshotTable)
          .where(
            inArray(
              itemSnapshotTable.repositoryId,
              rowList.map(({ id }) => id),
            ),
          )
          .orderBy(itemSnapshotTable.number);

        return rowList.map((row) =>
          prepareStoredRepository(
            row,
            itemRowList.filter(({ repositoryId }) => repositoryId === row.id),
          ),
        );
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    );
  }
}
