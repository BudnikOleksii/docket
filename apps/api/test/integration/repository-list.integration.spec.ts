import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import type { RepositoryAnswers } from '../../src/modules/github/stored-answer.schema';

import { RepositoryListRepository } from '../../src/modules/github/repository-list.repository';
import { useLiveApp } from '../helpers/live-app';

const NOW = new Date('2026-12-24T13:00:00Z');
const ONE_MS_LATER = new Date('2026-12-24T13:00:00.001Z');
const READ_AT = new Date('2026-12-24T12:59:00Z');
const GITHUB_ID = 1001;
const ANSWERS: RepositoryAnswers = {
  pullPageList: [],
  openPullPageList: [],
  issuePageList: [],
  config: { etag: null, hasNextPage: false, data: { content: '', encoding: 'base64' } },
};

const context = useLiveApp();

let pool: Pool | undefined = undefined;

const createRepository = (): RepositoryListRepository => {
  if (pool === undefined) {
    throw new Error('There is no database');
  }

  return new RepositoryListRepository(drizzle(pool));
};

const prepareNameList = (...nameList: string[]) =>
  nameList.map((name) => ({ owner: 'owner', name }));

const prepareAdded = (name: string, gitHubId = GITHUB_ID) => ({
  owner: 'owner',
  name,
  gitHubId,
  readAt: READ_AT,
  answers: ANSWERS,
  itemList: [],
});

const findNames = async (repository: RepositoryListRepository): Promise<string> => {
  const entryList = await repository.findEntryList();

  return entryList.map(({ owner, name }) => `${owner}/${name}`).join(' ');
};

beforeAll(() => {
  pool = new Pool({ connectionString: context.getDatabaseUrl() });
});

afterAll(async () => {
  await pool?.end();
});

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the import', () => {
  it('lists the repositories in their order, on the rows that are stored already', async () => {
    const repository = createRepository();
    await context.queryRows(
      `insert into repository (owner, name, read_at) values
        ('owner', 'third', null),
        ('owner', 'old', now()),
        ('Owner', 'Second', '${READ_AT.toISOString()}'),
        ('owner', 'first', null)`,
    );
    await repository.importOnce(prepareNameList('first', 'second', 'third', 'fourth'));

    expect(await findNames(repository)).toBe('owner/first owner/second owner/third owner/fourth');
    expect(await repository.findEntryList()).toMatchObject([
      { listedAt: NOW, readAt: null },
      { listedAt: ONE_MS_LATER, readAt: READ_AT },
      {},
      {},
    ]);
    expect(await context.queryRows('select name from repository where listed_at is null')).toEqual([
      { name: 'old' },
    ]);

    await repository.add(prepareAdded('old'));

    expect(await findNames(repository)).toBe(
      'owner/first owner/second owner/third owner/fourth owner/old',
    );
  });

  it('takes the row with the same letter case when there is more than one', async () => {
    const repository = createRepository();
    await context.queryRows(
      "insert into repository (owner, name, read_at) values ('Owner', 'demo', now()), ('owner', 'demo', null)",
    );
    await repository.importOnce(prepareNameList('demo'));

    expect(await context.queryRows('select owner from repository where listed_at is null')).toEqual(
      [{ owner: 'Owner' }],
    );
  });

  it.each([
    { name: 'after everything was removed', first: ['demo'] },
    { name: 'after a first start without repositories', first: [] },
  ])('happens once, also $name', async ({ first }) => {
    const repository = createRepository();
    await repository.importOnce(prepareNameList(...first));
    await repository.remove({ owner: 'owner', name: 'demo' });
    await repository.importOnce(prepareNameList('demo', 'other'));

    expect(await repository.findEntryList()).toEqual([]);
  });

  it('is not done when it fails in the middle', async () => {
    const repository = createRepository();

    await context.queryRows(
      "alter table repository add constraint no_bad check (name <> 'bad') not valid",
    );

    try {
      await expect(repository.importOnce(prepareNameList('demo', 'bad'))).rejects.toThrow();
    } finally {
      await context.queryRows('alter table repository drop constraint no_bad');
    }

    expect(await repository.findEntryList()).toEqual([]);

    await repository.importOnce(prepareNameList('demo'));

    expect(await findNames(repository)).toBe('owner/demo');
  });
});

/** `owner/demo` has an id and everything that can be stored of it, `owner/other` has an item. */
const createFilledRepository = async (): Promise<RepositoryListRepository> => {
  const repository = createRepository();
  await repository.importOnce(prepareNameList('demo', 'other'));
  const [entry] = await repository.findEntryList();
  await repository.identify(entry?.id ?? 0, GITHUB_ID);
  await context.queryRows(
    `update repository set answers = '{}', read_at = now(), failure_code = 'LIMIT_REACHED', failed_since = now(), limit_ends_at = now() where name = 'demo'`,
  );
  await context.queryRows(
    `insert into item_snapshot select id, 1, 'sha', now(), now(), now(), '{}' from repository`,
  );

  return repository;
};

describe('an entry', () => {
  it('is found and removed in any letter case', async () => {
    const repository = await createFilledRepository();

    expect(await repository.findEntry({ owner: 'OWNER', name: 'Demo' })).toMatchObject({
      name: 'demo',
    });

    await repository.remove({ owner: 'OWNER', name: 'Demo' });
    await repository.remove({ owner: 'owner', name: 'unknown' });

    expect(await findNames(repository)).toBe('owner/other');
    expect(await repository.findEntry({ owner: 'owner', name: 'demo' })).toBeUndefined();
    expect(await repository.findEntryByGitHubId(GITHUB_ID)).toBeUndefined();
  });

  it('leaves a row with its name and its id only', async () => {
    const repository = await createFilledRepository();
    await repository.remove({ owner: 'owner', name: 'demo' });

    expect(await repository.findNameList(GITHUB_ID)).toEqual(prepareNameList('demo'));
    expect(
      await context.queryRows(
        "select listed_at, answers, read_at, failure_code, failed_since, limit_ends_at from repository where name = 'demo'",
      ),
    ).toEqual([
      {
        listed_at: null,
        answers: null,
        read_at: null,
        failure_code: null,
        failed_since: null,
        limit_ends_at: null,
      },
    ]);
    expect(await context.queryRows('select * from item_snapshot')).toHaveLength(1);
  });

  it('comes back on its row, at the end and with the name of today', async () => {
    const repository = createRepository();
    await repository.importOnce(prepareNameList('demo', 'other'));
    await repository.remove({ owner: 'owner', name: 'demo' });
    await repository.add({ ...prepareAdded('Demo'), owner: 'Owner' });

    expect(await findNames(repository)).toBe('owner/other Owner/Demo');
    expect(await context.queryRows('select id from repository')).toHaveLength(
      ['demo', 'other'].length,
    );
    expect(await repository.findEntryByGitHubId(GITHUB_ID)).toMatchObject({
      name: 'Demo',
      readAt: READ_AT,
      failure: null,
    });
  });
});
