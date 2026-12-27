import { Inject, Injectable } from '@nestjs/common';
import { and, eq, or } from 'drizzle-orm';

import type { Database } from '../../database/database.types';

import { DRIZZLE } from '../../database/database.constants';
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

const checkIsRepository = ({ owner, name }: RepositoryKey) =>
  and(eq(seenMarkTable.owner, owner.toLowerCase()), eq(seenMarkTable.name, name.toLowerCase()));

const checkIsItem = (item: ItemKey) =>
  and(checkIsRepository(item), eq(seenMarkTable.number, item.number));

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

  /** A mark that is there keeps its time. */
  async add({ owner, name, number, itemKey }: SeenMark, markedAt: Date): Promise<void> {
    await this.database
      .insert(seenMarkTable)
      .values({
        owner: owner.toLowerCase(),
        name: name.toLowerCase(),
        number,
        itemKey,
        markedAt,
      })
      .onConflictDoNothing();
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
