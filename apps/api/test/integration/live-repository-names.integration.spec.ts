import { EventEmitter, once } from 'node:events';
import { describe, expect, it, vi } from 'vitest';

import type { LiveApp } from '../helpers/live-app';

import { formatTime, preparePull, setTime, useLiveQueue } from '../helpers/live-queue';

const OK = 200;
const CONFLICT = 409;
const OLD_PATH = '/repos/owner/old';
const NEW_PATH = '/repos/owner/new';
const OTHER_PATH = '/repos/owner/other';
const FIRST_PATH = '/repos/owner/first';
const SECOND_PATH = '/repos/owner/second';

const { github, start, queryRows } = useLiveQueue();

const prepareListed = (name: string) => ({
  status: 409,
  answer: { code: 'ALREADY_LISTED', repository: { owner: 'owner', name }, gitHubFailureCode: null },
});

const fetchNames = async (app: LiveApp): Promise<string> => {
  const { repositoryList } = await app.fetchRepositoryList();

  return repositoryList.map(({ owner, name }) => `${owner}/${name}`).join(' ');
};

const setRepository = (name: string, number = 1): void => {
  github.repositoryByName.set(`owner/${name}`, { pullList: [preparePull({ number })] });
};

const setRenamed = (): void => {
  setRepository('old');
  github.rename('owner/old', 'owner/new');
};

const setRenamedTwice = (): void => {
  setRepository('first');
  github.rename('owner/first', 'owner/second');
  github.rename('owner/second', 'owner/third');
};

describe('a repository that is in the list', () => {
  it('is not added in another letter case, and GitHub is not asked', async () => {
    const app = await start();

    expect(await app.addRepository('Owner/DEMO')).toEqual(prepareListed('demo'));
    expect(github.requestList).toEqual([]);
  });

  it('has its name of today when it was added under an old one', async () => {
    setRenamed();
    const app = await start({ repositoryNameList: [] });

    expect(await app.addRepository('owner/old')).toMatchObject({
      status: 200,
      answer: { owner: 'owner', name: 'new' },
    });
    expect(await app.addRepository('owner/old')).toEqual(prepareListed('new'));
    expect(await app.addRepository('owner/new')).toEqual(prepareListed('new'));
    expect(await fetchNames(app)).toBe('owner/new');
  });

  it('is not added under its new name when the owner had added it before', async () => {
    setRepository('old');
    const app = await start({ repositoryNameList: [] });
    await app.addRepository('owner/old');
    github.rename('owner/old', 'owner/new');

    expect(await app.addRepository('owner/new')).toEqual(prepareListed('old'));
    expect(await fetchNames(app)).toBe('owner/old');
  });

  it('is not added under its new name when it came from the environment and was never read', async () => {
    setRenamed();
    const app = await start({ repositoryNameList: ['old'] });

    expect(await app.addRepository('owner/new')).toEqual(prepareListed('old'));
    expect(await fetchNames(app)).toBe('owner/old');
  });

  it('is added once when two requests come at the same time', async () => {
    setRepository('demo');
    const app = await start({ repositoryNameList: [] });
    const answerList = await Promise.all([
      app.addRepository('owner/demo'),
      app.addRepository('owner/demo'),
    ]);

    expect(answerList.map(({ status }) => status).toSorted()).toEqual([OK, CONFLICT]);
    expect(answerList).toContainEqual(prepareListed('demo'));
    expect(await fetchNames(app)).toBe('owner/demo');
  });
});

describe('another repository that was never read', () => {
  it.each([
    { answer: { isBroken: true }, code: 'GITHUB_NOT_ANSWERING' },
    { answer: { status: 500 }, code: 'GITHUB_NOT_ANSWERING' },
    { answer: { status: 401 }, code: 'TOKEN_REFUSED' },
    { answer: { status: 429 }, code: 'LIMIT_REACHED' },
    { answer: { body: 'something else' }, code: 'ANSWER_NOT_READABLE' },
    { answer: { body: { id: 5, full_name: 'other' } }, code: 'ANSWER_NOT_READABLE' },
  ])('refuses an adding with $code after $answer: it may be the same', async ({ answer, code }) => {
    setRepository('demo');
    setRepository('other');
    github.intercept = ({ path }) => (path === OTHER_PATH ? answer : undefined);
    const app = await start({ repositoryNameList: ['other'] });

    expect(await app.addRepository('owner/demo')).toEqual({
      status: 502,
      answer: { code: 'GITHUB_FAILED', repository: null, gitHubFailureCode: code },
    });
    expect(await fetchNames(app)).toBe('owner/other');
  });

  it.each([
    { answer: { status: 403 } },
    { answer: { status: 404 } },
    { answer: { status: 410 } },
    { answer: { status: 451 } },
  ])('is another one when GitHub answers $answer', async ({ answer }) => {
    setRepository('demo');
    github.intercept = ({ path }) => (path === OTHER_PATH ? answer : undefined);
    const app = await start({ repositoryNameList: ['other'] });

    expect(await app.addRepository('owner/demo')).toMatchObject({ status: 200 });
    expect(await fetchNames(app)).toBe('owner/other owner/demo');
    expect(await queryRows("select github_id from repository where name = 'other'")).toEqual([
      { github_id: null },
    ]);
  });
});

describe('the identity of a repository', () => {
  it('is asked for before the first reading and never again', async () => {
    setRepository('demo');
    const app = await start();
    await app.fetchQueue();

    expect(github.pathList[0]).toBe('/repos/owner/demo');
    expect(await queryRows('select github_id::int from repository')).toEqual([
      { github_id: github.getId('owner/demo') },
    ]);

    github.requestList = [];
    setTime('13:05:00');
    await app.fetchQueue();

    expect(github.pathList).not.toEqual([]);
    expect(github.pathList).not.toContain('/repos/owner/demo');
  });

  it('keeps the name in the list when only GitHub has another one', async () => {
    setRenamed();
    const app = await start({ repositoryNameList: ['old'] });
    const { repositoryList } = await app.fetchQueue();

    expect(repositoryList).toEqual([
      { owner: 'owner', name: 'old', readAt: formatTime('13:00:00'), failure: null },
    ]);
  });
});

/**
 * Holds the request for the later name, so the earlier one gets its id before it. The redirect of
 * the earlier one leads to the same address, so it has to come after the held request.
 */
const holdIdentity = (heldPath: string, earlierPath: string): (() => void) => {
  const signals = new EventEmitter();
  const isReached = once(signals, 'reached');
  const isReleased = once(signals, 'released');
  github.intercept = ({ path }) => {
    if (path !== heldPath) {
      return path === earlierPath ? { until: isReached } : undefined;
    }

    github.intercept = () => undefined;
    signals.emit('reached');

    return { until: isReleased };
  };

  return () => signals.emit('released');
};

const waitForOneRow = async (condition: string): Promise<void> => {
  await vi.waitFor(
    async () => {
      expect(await queryRows(`select 1 from repository where ${condition}`)).toHaveLength(1);
    },
    { timeout: 5000 },
  );
};

describe('two names of one repository in the environment', () => {
  it('become one entry before the answer, also when their readings end one after the other', async () => {
    setRenamed();
    await queryRows("insert into seen_mark values ('owner', 'old', 1, 'row', now())");
    const release = holdIdentity(NEW_PATH, OLD_PATH);
    const app = await start({ repositoryNameList: ['old', 'new'] });
    const answer = app.fetchQueue();
    await waitForOneRow('read_at is not null');
    release();

    // `waitFor` moves the clock of the test.
    expect(await answer).toMatchObject({
      repositoryList: [{ owner: 'owner', name: 'new', readAt: expect.any(String), failure: null }],
      dayList: [{ mergedCount: 1 }],
    });
    expect(await fetchNames(app)).toBe('owner/new');
    expect(await queryRows('select name from seen_mark')).toEqual([{ name: 'new' }]);
  });

  it('become the entry that had the id first when GitHub has a third name', async () => {
    setRenamedTwice();
    await queryRows("insert into seen_mark values ('owner', 'second', 1, 'row', now())");
    const release = holdIdentity(SECOND_PATH, FIRST_PATH);
    const app = await start({ repositoryNameList: ['first', 'second'] });
    const answer = app.fetchQueue();
    await waitForOneRow('read_at is not null');
    release();

    expect(await answer).toMatchObject({ repositoryList: [{ owner: 'owner', name: 'first' }] });
    expect(await fetchNames(app)).toBe('owner/first');
    expect(await queryRows('select name from seen_mark')).toEqual([{ name: 'first' }]);
  });

  it('leave the listed one in the list when the other one was removed and is asked for later', async () => {
    setRenamed();
    setRepository('demo');
    const app = await start({ repositoryNameList: ['old', 'new'] });
    await app.removeRepository('owner/new');
    const release = holdIdentity(NEW_PATH, OLD_PATH);
    const answer = app.addRepository('owner/demo');
    await waitForOneRow("name = 'old' and github_id is not null");
    release();

    expect(await answer).toMatchObject({ status: 200 });
    expect(await fetchNames(app)).toBe('owner/old owner/demo');
  });
});
