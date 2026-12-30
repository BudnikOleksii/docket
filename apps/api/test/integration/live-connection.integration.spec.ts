import { describe, expect, it } from 'vitest';

import type { LiveApp } from '../helpers/live-app';

import { setTime, useLiveQueue } from '../helpers/live-queue';

const SECOND_MS = 1000;
const RESET = String(Date.parse('2026-12-24T13:10:00Z') / SECOND_MS);
const LIMIT = {
  status: 403,
  headers: { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': RESET },
  body: {},
};
const MAX_WAIT_MS = 300;
const DELAY_MS = 50;
/** Longer than the wait of the check, shorter than the one of a request. */
const SLOW_MS = 1000;
const DEMO = '/repos/owner/demo';
const OTHER = '/repos/owner/other';

const { github, start, queryRows } = useLiveQueue();

const startWith = async (
  repositoryNameList: string[] = ['demo', 'other'],
  maxWaitMs?: number,
): Promise<LiveApp> => {
  repositoryNameList.forEach((name) => {
    github.repositoryByName.set(`owner/${name}`, { pullList: [] });
  });

  return start({ repositoryNameList, ...(maxWaitMs === undefined ? {} : { maxWaitMs }) });
};

const prepareEntry = (name: string, reading: string, writing = 'NOT_KNOWN') => ({
  owner: 'owner',
  name,
  reading,
  writing,
});

const prepareConnected = (...repositoryList: ReturnType<typeof prepareEntry>[]) => ({
  isRecorded: false,
  login: 'owner',
  failureCode: null,
  repositoryList,
});

const prepareFailed = (failureCode: string) => ({
  isRecorded: false,
  login: null,
  failureCode,
  repositoryList: [],
});

describe('the connection of a token that can read', () => {
  it('has the login and each repository, and changes neither the list nor what is stored', async () => {
    const app = await startWith();
    const rowList = await queryRows('select * from repository order by id');

    // After the test the local GitHub checks that it got only `GET`.
    expect(await app.fetchConnection()).toEqual(
      prepareConnected(prepareEntry('demo', 'WORKS'), prepareEntry('other', 'WORKS')),
    );
    expect(github.requestList.length).toBeGreaterThan(0);
    expect(await queryRows('select * from repository order by id')).toEqual(rowList);
  });

  it('has the order of the list when the first repository answers last', async () => {
    const app = await startWith();
    github.intercept = ({ path }) => (path.startsWith(DEMO) ? { delayMs: DELAY_MS } : undefined);
    const { repositoryList } = await app.fetchConnection();

    expect(repositoryList.map(({ name }) => name)).toEqual(['demo', 'other']);
  });

  it('has only the login with an empty list', async () => {
    const app = await startWith([]);

    expect(await app.fetchConnection()).toEqual(prepareConnected());
  });
});

describe('a missing right', () => {
  it.each([{ status: 403 }, { status: 404 }])(
    'is there for a repository that gets $status',
    async ({ status }) => {
      const app = await startWith();
      github.intercept = ({ path }) => (path.startsWith(DEMO) ? { status, body: {} } : undefined);

      expect(await app.fetchConnection()).toEqual(
        prepareConnected(
          prepareEntry('demo', 'NO_ACCESS', 'NO_ACCESS'),
          prepareEntry('other', 'WORKS'),
        ),
      );
    },
  );

  it.each(
    ['branches', 'issues', 'pulls'].flatMap((part) => [
      { part, status: 403 },
      { part, status: 404 },
    ]),
  )('is there when $part gets $status', async ({ part, status }) => {
    const app = await startWith(['demo']);
    github.intercept = ({ path }) =>
      path.startsWith(`${DEMO}/${part}`) ? { status, body: {} } : undefined;

    expect(await app.fetchConnection()).toEqual(
      prepareConnected(prepareEntry('demo', 'NO_ACCESS')),
    );
  });

  it('is there for writing to an archived repository', async () => {
    const app = await startWith(['demo']);
    github.repositoryByName.set('owner/demo', { pullList: [], isArchived: true });

    expect(await app.fetchConnection()).toEqual(
      prepareConnected(prepareEntry('demo', 'WORKS', 'NO_ACCESS')),
    );
  });

  it('is not taken from the permissions of a repository', async () => {
    const app = await startWith(['demo']);
    const permissions = { push: false, triage: false };
    github.repositoryByName.set('owner/demo', { pullList: [], permissions });

    expect(await app.fetchConnection()).toEqual(prepareConnected(prepareEntry('demo', 'WORKS')));
  });
});

describe('a connection without an answer', () => {
  it('is not known only for the repositories that it is about', async () => {
    const app = await startWith();
    github.intercept = ({ path }) => {
      if (path.startsWith(`${DEMO}/issues`)) {
        return { status: 500, body: {} };
      }

      return path === OTHER ? { isBroken: true } : undefined;
    };

    expect(await app.fetchConnection()).toEqual(
      prepareConnected(prepareEntry('demo', 'NOT_KNOWN'), prepareEntry('other', 'NOT_KNOWN')),
    );
  });

  it.each([
    { name: 'breaks it', answer: { isBroken: true } },
    { name: 'answers 500', answer: { status: 500, body: {} } },
    { name: 'takes too long', answer: { delayMs: SLOW_MS } },
  ])('says so when GitHub $name', async ({ answer }) => {
    const app = await startWith(['demo'], MAX_WAIT_MS);
    github.intercept = () => answer;

    expect(await app.fetchConnection()).toEqual(prepareFailed('GITHUB_NOT_ANSWERING'));
  });

  it('comes after the longest wait with what is known until then', async () => {
    const app = await startWith(['demo', 'slow'], MAX_WAIT_MS);
    github.intercept = ({ path }) =>
      path.startsWith('/repos/owner/slow') ? { delayMs: SLOW_MS } : undefined;
    const startedAt = performance.now();

    expect(await app.fetchConnection()).toEqual(
      prepareConnected(prepareEntry('demo', 'WORKS'), prepareEntry('slow', 'NOT_KNOWN')),
    );
    expect(performance.now() - startedAt).toBeLessThan(SLOW_MS);
  });
});

describe('a refused token', () => {
  it.each([
    { name: 'at every request', checkIsRefused: () => true },
    { name: 'after the login', checkIsRefused: (path: string) => path !== '/user' },
  ])('leaves nothing $name', async ({ checkIsRefused }) => {
    const app = await startWith();
    github.intercept = ({ path }) => (checkIsRefused(path) ? { status: 401, body: {} } : undefined);

    expect(await app.fetchConnection()).toEqual(prepareFailed('TOKEN_REFUSED'));
  });
});

describe('a limit of requests', () => {
  it('of a repository in the list stops the check, and it goes on after the end', async () => {
    const app = await startWith(['demo']);
    github.intercept = () => LIMIT;
    await app.fetchQueue();
    github.intercept = () => undefined;
    github.requestList = [];

    expect(await app.fetchConnection()).toEqual(prepareFailed('LIMIT_REACHED'));
    expect(github.requestList).toEqual([]);

    setTime('13:10:01');

    expect(await app.fetchConnection()).toMatchObject({ login: 'owner' });
  });

  it('that comes after the login leaves what is known, and stops the next check', async () => {
    const app = await startWith();
    github.intercept = ({ path }) => (path === OTHER ? { ...LIMIT, delayMs: DELAY_MS } : undefined);

    expect(await app.fetchConnection()).toEqual(
      prepareConnected(prepareEntry('demo', 'WORKS'), prepareEntry('other', 'NOT_KNOWN')),
    );

    github.intercept = () => undefined;
    github.requestList = [];

    expect(await app.fetchConnection()).toEqual(prepareFailed('LIMIT_REACHED'));
    expect(github.requestList).toEqual([]);
  });
});
