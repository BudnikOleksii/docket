import { describe, expect, it } from 'vitest';

import type { LiveApp } from '../helpers/live-app';

import {
  fetchSummary,
  formatTime,
  preparePull,
  prepareRiskyPull,
  setTime,
  useLiveQueue,
} from '../helpers/live-queue';
import { DEFAULT_CONFIG } from '../helpers/local-github';

const SECOND_MS = 1000;
const NO_CONTENT = { status: 204, answer: undefined };
const RESET = String(Date.parse('2026-12-24T13:10:00Z') / SECOND_MS);
const LIMIT = {
  status: 403,
  headers: { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': RESET },
  body: {},
};

const { github, start, setPullList, queryRows } = useLiveQueue();

const prepareEntry = (name: string, time = '13:00:00') => ({
  owner: 'owner',
  name,
  readAt: formatTime(time),
  failure: null,
});

const prepareAdded = (name: string, time?: string) => ({
  status: 200,
  answer: prepareEntry(name, time),
});

const prepareFailed = (gitHubFailureCode: string) => ({
  status: 502,
  answer: { code: 'GITHUB_FAILED', repository: null, gitHubFailureCode },
});

const fetchNames = async (app: LiveApp): Promise<string> => {
  const { repositoryList } = await app.fetchRepositoryList();

  return repositoryList.map(({ owner, name }) => `${owner}/${name}`).join(' ');
};

const startEmpty = async (): Promise<LiveApp> => start({ repositoryNameList: [] });

const setRepository = (name: string, config?: unknown): void => {
  github.repositoryByName.set(`owner/${name}`, {
    pullList: [preparePull({ number: name.length })],
    config,
  });
};

/** The last reading of `owner/demo` met a limit; GitHub would answer about `owner/other` now. */
const startWithLimit = async (): Promise<LiveApp> => {
  setRepository('demo');
  setRepository('other');
  github.intercept = () => LIMIT;
  const app = await start();
  await app.fetchQueue();
  github.intercept = () => undefined;
  github.requestList = [];

  return app;
};

describe('the list', () => {
  it('has the time and the failure of each repository, and GitHub is not asked', async () => {
    setRepository('demo');
    setRepository('other', null);
    const app = await start({ repositoryNameList: ['demo', 'other'] });
    await app.fetchQueue();
    github.requestList = [];
    setTime('14:00:00');

    expect(await app.fetchRepositoryList()).toEqual({
      isRecorded: false,
      repositoryList: [
        prepareEntry('demo'),
        {
          owner: 'owner',
          name: 'other',
          readAt: null,
          failure: {
            code: 'CONFIG_NOT_READABLE',
            since: formatTime('13:00:00'),
            limitEndsAt: null,
          },
        },
      ],
    });
    expect(github.requestList).toEqual([]);
  });

  it('has neither a time nor a failure before the first reading', async () => {
    const app = await start();

    expect(await app.fetchRepositoryList()).toEqual({
      isRecorded: false,
      repositoryList: [{ owner: 'owner', name: 'demo', readAt: null, failure: null }],
    });
  });

  it('does not have a repository that is only stored, and nothing asks about it', async () => {
    setRepository('demo');
    await queryRows("insert into repository (owner, name, read_at) values ('owner', 'old', now())");
    const app = await start();
    const { repositoryList } = await app.fetchQueue();

    expect(await fetchNames(app)).toBe('owner/demo');
    expect(repositoryList).toEqual([prepareEntry('demo')]);
    expect(github.pathList.filter((path) => path.includes('old'))).toEqual([]);
    expect(await app.fetchItem('owner/old/1')).toMatchObject({ status: 404 });
  });

  it('can be empty: then the queue is empty and nothing is sent', async () => {
    const app = await startEmpty();

    expect(await app.fetchQueue()).toEqual({ repositoryList: [], waitingList: [], dayList: [] });
    expect(await app.fetchRepositoryList()).toEqual({ isRecorded: false, repositoryList: [] });
    expect(github.requestList).toEqual([]);
  });
});

describe('an adding', () => {
  it('reads the repository, and the next queue has its items without asking again', async () => {
    setPullList(prepareRiskyPull());
    const app = await startEmpty();

    expect(await app.addRepository('owner/demo')).toEqual(prepareAdded('demo'));
    expect(await app.fetchRepositoryList()).toMatchObject({
      repositoryList: [prepareEntry('demo')],
    });

    github.requestList = [];

    expect(await fetchSummary(app)).toMatchObject({ waiting: '5 APPROVAL_NEEDED' });
    expect(github.requestList).toEqual([]);
  });

  it.each([
    'https://github.com/owner/demo',
    'https://github.com/owner/demo/',
    'https://github.com/owner/demo.git',
    'github.com/owner/demo',
    'https://github.com/owner/demo?tab=readme-ov-file#readme',
  ])('takes the address %s', async (address) => {
    setRepository('demo');
    const app = await startEmpty();

    expect(await app.addRepository(address)).toEqual(prepareAdded('demo'));
  });

  it('keeps the letter case of GitHub', async () => {
    setRepository('demo');
    const app = await startEmpty();

    expect(await app.addRepository('Owner/DEMO')).toEqual(prepareAdded('demo'));
  });

  it.each([
    '',
    'demo',
    'owner/..',
    'https://example.com/owner/demo',
    'https://github.com/owner/demo/pull/5',
    ['owner/demo'],
    undefined,
  ])('gets 400 for %j, and nothing is sent', async (repository) => {
    setRepository('demo');
    const app = await startEmpty();

    expect(await app.addRepository(repository)).toMatchObject({ status: 400 });
    expect(github.requestList).toEqual([]);
  });

  it('says that there is no access', async () => {
    const app = await startEmpty();

    expect(await app.addRepository('owner/secret')).toEqual(prepareFailed('ACCESS_DENIED'));
    expect(await fetchNames(app)).toBe('');
  });

  it.each([
    { name: 'missing', config: null },
    { name: 'not JSON', config: '{' },
    { name: 'without humans', config: { ...DEFAULT_CONFIG, humans: undefined } },
  ])('says that the config is $name', async ({ config }) => {
    setRepository('demo', config);
    const app = await startEmpty();

    expect(await app.addRepository('owner/demo')).toEqual(prepareFailed('CONFIG_NOT_READABLE'));
    expect(await fetchNames(app)).toBe('');
  });

  it('adds nothing when GitHub stops in the middle', async () => {
    setRepository('demo');
    github.intercept = ({ path }) =>
      path.includes('state=closed') ? { isBroken: true } : undefined;
    const app = await startEmpty();

    expect(await app.addRepository('owner/demo')).toEqual(prepareFailed('GITHUB_NOT_ANSWERING'));
    expect(github.pathList).toContain('/repos/owner/demo/contents/afk.config.json');
    expect(await fetchNames(app)).toBe('');
    expect(await app.fetchQueue()).toMatchObject({ repositoryList: [] });
    expect(await queryRows('select * from repository')).toEqual([]);
  });

  it('is stopped by the end of the API, and then adds nothing', async () => {
    setRepository('demo');
    const { isReached, release } = github.holdAnswers('/contents/');
    const app = await startEmpty();
    const adding = app.addRepository('owner/demo').catch(() => undefined);
    await isReached;
    await app.close();
    release();
    await adding;

    expect(await queryRows('select * from repository')).toEqual([]);
  });
});

describe('a limit of requests', () => {
  it('of a repository in the list refuses an adding, and so it does after a restart', async () => {
    const app = await startWithLimit();

    expect(await app.addRepository('owner/other')).toEqual(prepareFailed('LIMIT_REACHED'));

    const nextApp = await start();

    expect(await nextApp.addRepository('owner/other')).toEqual(prepareFailed('LIMIT_REACHED'));
    expect(github.requestList).toEqual([]);
  });

  it('that an adding met refuses the next one until its end', async () => {
    setRepository('demo');
    github.intercept = () => LIMIT;
    const app = await startEmpty();

    expect(await app.addRepository('owner/demo')).toEqual(prepareFailed('LIMIT_REACHED'));

    github.intercept = () => undefined;
    setTime('13:09:59');

    expect(await app.addRepository('owner/demo')).toEqual(prepareFailed('LIMIT_REACHED'));
    expect(github.requestList).toHaveLength(1);

    setTime('13:10:01');

    expect(await app.addRepository('owner/demo')).toEqual(prepareAdded('demo', '13:10:01'));
  });

  it('of a repository that was removed refuses an adding', async () => {
    const app = await startWithLimit();

    expect(await app.removeRepository('owner/demo')).toEqual(NO_CONTENT);
    expect(await app.addRepository('owner/other')).toEqual(prepareFailed('LIMIT_REACHED'));
    expect(github.requestList).toEqual([]);
  });
});

describe('the first start', () => {
  it('lists the repositories of the environment without asking GitHub', async () => {
    await queryRows(
      `insert into repository (owner, name, read_at) values
        ('owner', 'demo', '2026-12-24T12:00:00Z'), ('owner', 'old', now())`,
    );
    const app = await start({ repositoryNameList: ['other', 'demo'] });

    expect(await app.fetchRepositoryList()).toMatchObject({
      repositoryList: [{ name: 'other', readAt: null }, prepareEntry('demo', '12:00:00')],
    });
    expect(github.requestList).toEqual([]);
  });

  it('is not repeated: only the list decides after it', async () => {
    setRepository('third');
    const environment = { repositoryNameList: ['demo', 'other'] };
    const app = await start(environment);
    await app.removeRepository('owner/demo');
    await app.addRepository('owner/third');

    expect(await fetchNames(await start(environment))).toBe('owner/other owner/third');

    await app.removeRepository('owner/other');
    await app.removeRepository('owner/third');

    expect(await fetchNames(await start(environment))).toBe('');
  });

  it('is over also when it had no repository', async () => {
    await startEmpty();

    expect(await fetchNames(await start())).toBe('');
  });
});

describe('a request of another page', () => {
  it.each([
    { name: 'the media type JSON', changes: { 'content-type': 'text/plain' } },
    { name: 'the header', changes: { 'x-docket-request': '' } },
    { name: 'the origin of Docket', changes: { origin: 'https://example.com' } },
  ])('gets 403 without $name and changes nothing', async ({ changes }) => {
    setRepository('other');
    const app = await start();
    const headers = { ...app.getWritingHeaders(), ...changes };

    expect(await app.addRepository('owner/other', headers)).toMatchObject({ status: 403 });
    expect(await app.removeRepository('owner/demo', headers)).toMatchObject({ status: 403 });
    expect(await fetchNames(app)).toBe('owner/demo');
    expect(github.requestList).toEqual([]);
  });
});
