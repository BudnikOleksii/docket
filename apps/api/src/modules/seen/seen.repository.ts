import { Inject, Injectable } from '@nestjs/common';
import { and, eq, or } from 'drizzle-orm';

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

const checkIsRepository = ({ owner, name }: RepositoryKey) =>
  and(eq(seenMarkTable.owner, owner.toLowerCase()), eq(seenMarkTable.name, name.toLowerCase()));

const checkIsItem = (item: ItemKey) =>
  and(checkIsRepository(item), eq(seenMarkTable.number, item.number));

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
      .where(or(...repositoryList.map((repository) => checkIsRepository(repository))));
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
}
