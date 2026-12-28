import { Inject, Injectable } from '@nestjs/common';
import { and, desc, eq, inArray, isNotNull, isNull, notInArray, sql } from 'drizzle-orm';

import type { RepositoryName } from '@docket/config/src/repository/repository-name';

import type { Database } from '../../database/database.types';
import type { RepositoryEntry, StoredItem } from './github.repository';
import type { RepositoryAnswers } from './stored-answer.schema';

import { DRIZZLE } from '../../database/database.constants';
import { itemSnapshotTable } from '../../database/schemas/item-snapshot.schema';
import { repositoryImportTable } from '../../database/schemas/repository-import.schema';
import { repositoryTable } from '../../database/schemas/repository.schema';
import { checkHasName, NO_FAILURE, prepareEntry, saveItemList } from './github.repository';
import { mapWithLimit } from './map-with-limit';

export interface AddedRepository extends RepositoryName {
  gitHubId: number;
  readAt: Date;
  answers: RepositoryAnswers;
  itemList: readonly StoredItem[];
}

interface MergeOptions {
  leavingId: number;
  stayingId: number;
  gitHubId: number;
}

type Reader = Pick<Database, 'select'>;
type Writer = Pick<Database, 'delete' | 'update'>;

const ENTRY_COLUMNS = {
  id: repositoryTable.id,
  owner: repositoryTable.owner,
  name: repositoryTable.name,
  gitHubId: repositoryTable.gitHubId,
  listedAt: repositoryTable.listedAt,
  readAt: repositoryTable.readAt,
  failureCode: repositoryTable.failureCode,
  failedSince: repositoryTable.failedSince,
  limitEndsAt: repositoryTable.limitEndsAt,
};

const isListed = isNotNull(repositoryTable.listedAt);

/** The time is the order of the list, so no two entries may have the same one. */
const getNextListedAt = async (database: Reader): Promise<Date> => {
  const [last] = await database
    .select({ listedAt: repositoryTable.listedAt })
    .from(repositoryTable)
    .where(isListed)
    .orderBy(desc(repositoryTable.listedAt))
    .limit(1);

  return new Date(Math.max(Date.now(), (last?.listedAt?.getTime() ?? 0) + 1));
};

/** Earlier versions kept a row for each letter case that they were told. */
const findStoredId = async (
  database: Reader,
  repository: RepositoryName,
): Promise<number | undefined> => {
  const rowList = await database
    .select(ENTRY_COLUMNS)
    .from(repositoryTable)
    .where(checkHasName(repository))
    .orderBy(sql`${repositoryTable.readAt} desc nulls last`, repositoryTable.id);
  const sameRow = rowList.find(
    ({ owner, name }) => owner === repository.owner && name === repository.name,
  );

  return (sameRow ?? rowList[0])?.id;
};

/** The row stays, because its id of GitHub finds the marks when the repository comes back. */
const removeEntry = async (database: Writer, repositoryId: number): Promise<void> => {
  await database
    .update(repositoryTable)
    .set({ listedAt: null, answers: null, readAt: null, ...NO_FAILURE })
    .where(eq(repositoryTable.id, repositoryId));
  await database.delete(itemSnapshotTable).where(eq(itemSnapshotTable.repositoryId, repositoryId));
};

/** Which repositories are in the list, and which of the stored ones are the same on GitHub. */
@Injectable()
export class RepositoryListRepository {
  constructor(@Inject(DRIZZLE) private readonly database: Database) {}

  /** Does nothing when it was done before, also when the list was empty then. */
  async importOnce(repositoryList: readonly RepositoryName[]): Promise<void> {
    await this.database.transaction(async (transaction) => {
      const importList = await transaction
        .insert(repositoryImportTable)
        .values({ importedAt: new Date() })
        .onConflictDoNothing()
        .returning();

      if (importList.length === 0) {
        return;
      }

      await mapWithLimit({
        inputList: repositoryList,
        // One after the other: the transaction has one connection, and each time is after the last.
        limit: 1,
        convert: async ({ owner, name }) => {
          const listedAt = await getNextListedAt(transaction);
          const storedId = await findStoredId(transaction, { owner, name });

          await (storedId === undefined
            ? transaction.insert(repositoryTable).values({ owner, name, listedAt })
            : transaction
                .update(repositoryTable)
                .set({ owner, name, listedAt })
                .where(eq(repositoryTable.id, storedId)));
        },
      });
    });
  }

  async findEntryList(): Promise<RepositoryEntry[]> {
    const rowList = await this.database
      .select(ENTRY_COLUMNS)
      .from(repositoryTable)
      .where(isListed)
      .orderBy(repositoryTable.listedAt, repositoryTable.id);

    return rowList.map((row) => prepareEntry(row));
  }

  /** In any letter case. */
  async findEntry(key: RepositoryName): Promise<RepositoryEntry | undefined> {
    const [row] = await this.database
      .select(ENTRY_COLUMNS)
      .from(repositoryTable)
      .where(and(isListed, checkHasName(key)));

    return row && prepareEntry(row);
  }

  async findEntryByGitHubId(gitHubId: number): Promise<RepositoryEntry | undefined> {
    const [row] = await this.database
      .select(ENTRY_COLUMNS)
      .from(repositoryTable)
      .where(and(isListed, eq(repositoryTable.gitHubId, gitHubId)));

    return row && prepareEntry(row);
  }

  /** Also the ones that are not in the list. */
  async findUnidentifiedList(): Promise<RepositoryEntry[]> {
    const rowList = await this.database
      .select(ENTRY_COLUMNS)
      .from(repositoryTable)
      .where(isNull(repositoryTable.gitHubId))
      .orderBy(repositoryTable.id);

    return rowList.map((row) => prepareEntry(row));
  }

  /** Every name under which Docket has kept this repository, in the list or not. */
  async findNameList(gitHubId: number): Promise<RepositoryName[]> {
    return this.database
      .select({ owner: repositoryTable.owner, name: repositoryTable.name })
      .from(repositoryTable)
      .where(eq(repositoryTable.gitHubId, gitHubId));
  }

  async identify(repositoryId: number, gitHubId: number): Promise<void> {
    await this.database
      .update(repositoryTable)
      .set({ gitHubId })
      .where(eq(repositoryTable.id, repositoryId));
  }

  /** For two entries that are the same repository. */
  async merge({ leavingId, stayingId, gitHubId }: MergeOptions): Promise<void> {
    await this.database.transaction(async (transaction) => {
      await removeEntry(transaction, leavingId);
      await transaction
        .update(repositoryTable)
        .set({ gitHubId })
        .where(inArray(repositoryTable.id, [leavingId, stayingId]));
    });
  }

  async add({ itemList, ...repository }: AddedRepository): Promise<void> {
    const numberList = itemList.map(({ number }) => number);

    await this.database.transaction(async (transaction) => {
      const storedId = await findStoredId(transaction, repository);
      const values = {
        ...repository,
        ...NO_FAILURE,
        listedAt: await getNextListedAt(transaction),
      };
      const [row] = await (storedId === undefined
        ? transaction.insert(repositoryTable).values(values).returning({ id: repositoryTable.id })
        : transaction
            .update(repositoryTable)
            .set(values)
            .where(eq(repositoryTable.id, storedId))
            .returning({ id: repositoryTable.id }));

      if (row === undefined) {
        throw new Error(`The repository ${repository.owner}/${repository.name} is not stored`);
      }

      await transaction
        .delete(itemSnapshotTable)
        .where(
          and(
            eq(itemSnapshotTable.repositoryId, row.id),
            notInArray(itemSnapshotTable.number, numberList),
          ),
        );
      await saveItemList(transaction, row.id, itemList);
    });
  }

  /** Removes what was read of it too. Does nothing when it is not in the list. */
  async remove(key: RepositoryName): Promise<void> {
    await this.database.transaction(async (transaction) => {
      const [row] = await transaction
        .select({ id: repositoryTable.id })
        .from(repositoryTable)
        .where(and(isListed, checkHasName(key)))
        .for('update');

      if (row !== undefined) {
        await removeEntry(transaction, row.id);
      }
    });
  }
}
