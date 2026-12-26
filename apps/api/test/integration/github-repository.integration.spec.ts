import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type { StoredItem } from '../../src/modules/github/github.repository';
import type { RepositoryAnswers } from '../../src/modules/github/stored-answer.schema';

import { GitHubRepository } from '../../src/modules/github/github.repository';
import { useLiveApp } from '../helpers/live-app';

const KEY = { owner: 'owner', name: 'demo' };
const EARLIER = new Date('2026-12-24T13:00:00Z');
const LATER = new Date('2026-12-24T13:00:01Z');
const ANSWERS: RepositoryAnswers = {
  pullPageList: [],
  openPullPageList: [],
  issuePageList: [],
  config: { etag: null, hasNextPage: false, data: { content: '', encoding: 'base64' } },
};

const context = useLiveApp();

const prepareItem = (headSha: string, readAt: Date): StoredItem => ({
  number: 5,
  headSha,
  updatedAt: EARLIER,
  mergedAt: null,
  readAt,
  answers: {
    issue: {
      number: 5,
      title: 'title',
      html_url: 'https://github.com/owner/demo/issues/5',
      created_at: '2026-12-24T08:00:00Z',
      updated_at: '2026-12-24T13:00:00Z',
      labels: [],
    },
    commentPageList: null,
    eventPageList: null,
  },
});

describe('GitHubRepository', () => {
  let pool: Pool | undefined = undefined;

  const start = async () => {
    if (pool === undefined) {
      throw new Error('There is no database');
    }

    const repository = new GitHubRepository(drizzle(pool));
    const { id } = await repository.findOrCreate(KEY);
    const saveReading = async (item: StoredItem): Promise<void> =>
      repository.saveReading({
        repositoryId: id,
        readAt: item.readAt,
        answers: ANSWERS,
        changedItemList: [item],
        numberList: [item.number],
      });
    const getHeadShaList = async () => {
      const { itemList } = await repository.findOrCreate(KEY);

      return itemList.map(({ headSha }) => headSha);
    };

    return { repository, id, saveReading, getHeadShaList };
  };

  beforeAll(() => {
    pool = new Pool({ connectionString: context.getDatabaseUrl() });
  });

  afterAll(async () => {
    await pool?.end();
  });

  it('stores one item, also a new one of a repository that was never read', async () => {
    const { repository, id, getHeadShaList } = await start();
    await repository.saveItem(id, prepareItem('first', EARLIER));

    expect(await getHeadShaList()).toEqual(['first']);

    await repository.saveItem(id, prepareItem('second', LATER));

    expect(await getHeadShaList()).toEqual(['second']);
    expect(await repository.findOrCreate(KEY)).toMatchObject({ readAt: null });
  });

  it('keeps an item when a reading that began earlier ends after it', async () => {
    const { repository, id, saveReading, getHeadShaList } = await start();
    await repository.saveItem(id, prepareItem('approval', LATER));
    await saveReading(prepareItem('old reading', EARLIER));

    expect(await getHeadShaList()).toEqual(['approval']);

    await saveReading(prepareItem('new reading', LATER));

    expect(await getHeadShaList()).toEqual(['new reading']);

    await repository.saveItem(id, prepareItem('old approval', EARLIER));

    expect(await getHeadShaList()).toEqual(['new reading']);
  });
});
