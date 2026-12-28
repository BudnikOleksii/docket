import { Inject, Injectable } from '@nestjs/common';
import { and, eq, or, sql } from 'drizzle-orm';

import type { Database } from '../../database/database.types';

import { DRIZZLE } from '../../database/database.constants';
import { createdIssueTable } from '../../database/schemas/created-issue.schema';
import { seenMarkTable } from '../../database/schemas/seen-mark.schema';

export interface RepositoryKey {
  owner: string;
  name: string;
}

export interface ItemKey extends RepositoryKey {
  number: number;
}

export interface SeenMark extends ItemKey {
  itemKey: string;
}

export interface CreatedIssue {
  itemKey: string;
  issueNumber: number;
}

export interface MarkedIssue extends CreatedIssue, SeenMark {}

type MarkWriter = Pick<Database, 'insert'>;

type RepositoryTable = typeof createdIssueTable | typeof seenMarkTable;

const checkIsRepository = (table: RepositoryTable, { owner, name }: RepositoryKey) =>
  and(eq(table.owner, owner.toLowerCase()), eq(table.name, name.toLowerCase()));

const checkIsItem = (item: ItemKey) =>
  and(checkIsRepository(seenMarkTable, item), eq(seenMarkTable.number, item.number));

const checkIsSameKey = (left: RepositoryKey, right: RepositoryKey): boolean =>
  left.owner.toLowerCase() === right.owner.toLowerCase() &&
  left.name.toLowerCase() === right.name.toLowerCase();

const prepareKey = ({ owner, name, number, itemKey }: SeenMark): SeenMark => ({
  owner: owner.toLowerCase(),
  name: name.toLowerCase(),
  number,
  itemKey,
});

/** A mark that is there keeps its time. */
const addMark = async (database: MarkWriter, mark: SeenMark, markedAt: Date): Promise<void> => {
  await database
    .insert(seenMarkTable)
    .values({ ...prepareKey(mark), markedAt })
    .onConflictDoNothing();
};

@Injectable()
export class SeenRepository {
  constructor(@Inject(DRIZZLE) private readonly database: Database) {}

  async findMarkList(repositoryList: readonly RepositoryKey[]): Promise<SeenMark[]> {
    // Without a condition the query would give every mark.
    if (repositoryList.length === 0) {
      return [];
    }

    return this.database
      .select({
        owner: seenMarkTable.owner,
        name: seenMarkTable.name,
        number: seenMarkTable.number,
        itemKey: seenMarkTable.itemKey,
      })
      .from(seenMarkTable)
      .where(
        or(...repositoryList.map((repository) => checkIsRepository(seenMarkTable, repository))),
      );
  }

  async findIssueList({ owner, name, number }: ItemKey): Promise<CreatedIssue[]> {
    const { owner: ownerColumn, name: nameColumn, number: numberColumn } = createdIssueTable;
    const isItem = and(
      eq(ownerColumn, owner.toLowerCase()),
      eq(nameColumn, name.toLowerCase()),
      eq(numberColumn, number),
    );

    return this.database
      .select({ itemKey: createdIssueTable.itemKey, issueNumber: createdIssueTable.issueNumber })
      .from(createdIssueTable)
      .where(isItem)
      .orderBy(createdIssueTable.itemKey);
  }

  async add(mark: SeenMark, markedAt: Date): Promise<void> {
    await addMark(this.database, mark, markedAt);
  }

  /** The number and the mark, or neither. It throws for a key that has a number already. */
  async addIssue({ issueNumber, ...mark }: MarkedIssue, createdAt: Date): Promise<void> {
    await this.database.transaction(async (transaction) => {
      await transaction
        .insert(createdIssueTable)
        .values({ ...prepareKey(mark), issueNumber, createdAt });
      await addMark(transaction, mark, createdAt);
    });
  }

  async remove(mark: SeenMark): Promise<void> {
    await this.database
      .delete(seenMarkTable)
      .where(and(checkIsItem(mark), eq(seenMarkTable.itemKey, mark.itemKey)));
  }

  async removeAll(item: ItemKey): Promise<void> {
    await this.database.delete(seenMarkTable).where(checkIsItem(item));
  }

  /** What the other name has already stays. */
  async move(from: RepositoryKey, target: RepositoryKey): Promise<void> {
    if (checkIsSameKey(from, target)) {
      return;
    }

    const owner = sql<string>`${target.owner.toLowerCase()}`.as('owner');
    const name = sql<string>`${target.name.toLowerCase()}`.as('name');

    await this.database.transaction(async (transaction) => {
      const { number, itemKey, markedAt } = seenMarkTable;
      const isMovedMark = checkIsRepository(seenMarkTable, from);
      await transaction
        .insert(seenMarkTable)
        .select(
          transaction
            .select({ owner, name, number, itemKey, markedAt })
            .from(seenMarkTable)
            .where(isMovedMark),
        )
        .onConflictDoNothing();
      await transaction.delete(seenMarkTable).where(isMovedMark);

      const { issueNumber, createdAt } = createdIssueTable;
      const isMovedIssue = checkIsRepository(createdIssueTable, from);
      await transaction
        .insert(createdIssueTable)
        .select(
          transaction
            .select({
              owner,
              name,
              number: createdIssueTable.number,
              itemKey: createdIssueTable.itemKey,
              issueNumber,
              createdAt,
            })
            .from(createdIssueTable)
            .where(isMovedIssue),
        )
        .onConflictDoNothing();
      await transaction.delete(createdIssueTable).where(isMovedIssue);
    });
  }
}
