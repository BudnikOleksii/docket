import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type { StoredItem } from '../../src/modules/github/github.repository';
import type { RepositoryAnswers } from '../../src/modules/github/stored-answer.schema';

import { GitHubRepository } from '../../src/modules/github/github.repository';
import { RepositoryListRepository } from '../../src/modules/github/repository-list.repository';
import { useLiveApp } from '../helpers/live-app';

const KEY = { owner: 'owner', name: 'demo' };
const EARLIER = new Date('2026-12-24T13:00:00Z');
const LATER = new Date('2026-12-24T13:00:01Z');
const FAILURE = { code: 'ACCESS_DENIED', limitEndsAt: null } as const;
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

    const database = drizzle(pool);
    const repository = new GitHubRepository(database);
    const listRepository = new RepositoryListRepository(database);
    await listRepository.importOnce([KEY]);
    const { id = 0 } = (await listRepository.findEntry(KEY)) ?? {};
    const saveReading = async (item: StoredItem): Promise<void> =>
      repository.saveReading({
        repositoryId: id,
        readAt: item.readAt,
        answers: ANSWERS,
        changedItemList: [item],
        numberList: [item.number],
      });
    const getHeadShaList = async () => {
      const { itemList } = await repository.findById(id);

      return itemList.map(({ headSha }) => headSha);
    };

    return { repository, listRepository, id, saveReading, getHeadShaList };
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
    expect(await repository.findListedByName(KEY)).toMatchObject({ readAt: null });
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

  it('stores nothing of a repository that was removed', async () => {
    const { repository, listRepository, id, saveReading, getHeadShaList } = await start();
    await saveReading(prepareItem('first', EARLIER));
    await listRepository.remove({ owner: 'OWNER', name: 'Demo' });

    expect(await getHeadShaList()).toEqual([]);
    expect(await repository.findListed()).toEqual([]);

    await saveReading(prepareItem('second', LATER));
    await repository.saveItem(id, prepareItem('approval', LATER));
    await repository.saveFailure({ ...FAILURE, repositoryId: id, failedAt: LATER });

    expect(await repository.findById(id)).toEqual({
      ...KEY,
      id,
      gitHubId: null,
      listedAt: null,
      readAt: null,
      failure: null,
      answers: undefined,
      itemList: [],
    });
  });

  it('keeps a newer reading when an older one ends or fails after it', async () => {
    const { repository, id, saveReading, getHeadShaList } = await start();
    await saveReading(prepareItem('new reading', LATER));
    await saveReading(prepareItem('old reading', EARLIER));
    await repository.saveFailure({ ...FAILURE, repositoryId: id, failedAt: EARLIER });

    expect(await getHeadShaList()).toEqual(['new reading']);
    expect(await repository.findById(id)).toMatchObject({ readAt: LATER, failure: null });

    await repository.saveFailure({ ...FAILURE, repositoryId: id, failedAt: LATER });

    expect(await repository.findById(id)).toMatchObject({
      readAt: LATER,
      failure: { code: 'ACCESS_DENIED', since: LATER },
    });
  });
});
