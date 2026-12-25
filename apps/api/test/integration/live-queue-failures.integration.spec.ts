import { describe, expect, it } from 'vitest';

import type { LiveApp } from '../helpers/live-app';

import {
  fetchSummary,
  formatTime,
  preparePull,
  setTime,
  useLiveQueue,
} from '../helpers/live-queue';
import { DEFAULT_CONFIG } from '../helpers/local-github';

const SECOND_MS = 1000;
const NOT_ANSWERING = 'GITHUB_NOT_ANSWERING';

const { github, start, setPullList } = useLiveQueue();

const formatReset = (time: string): string => String(Date.parse(`2026-12-24T${time}Z`) / SECOND_MS);

const prepareFailure = ({ code = NOT_ANSWERING, since = '13:05:00' } = {}) => ({
  code,
  since: formatTime(since),
  limitEndsAt: null,
});

const fetchDemo = async (app: LiveApp) => {
  const { repositoryByName } = await fetchSummary(app);

  return repositoryByName['demo'];
};

const countRequests = async (app: LiveApp, time: string): Promise<number> => {
  github.requestList = [];
  setTime(time);
  await app.fetchQueue();

  return github.requestList.length;
};

/** The stored data has the pull request 1 and was read at 13:00; it is 13:05 afterwards. */
const readOnce = async (): Promise<LiveApp> => {
  setPullList(preparePull({ number: 1 }));
  const app = await start();
  await app.fetchQueue();
  github.requestList = [];
  setTime('13:05:00');

  return app;
};

describe('a failed reading', () => {
  it.each([
    { answer: { isBroken: true }, code: NOT_ANSWERING },
    { answer: { status: 502 }, code: NOT_ANSWERING },
    { answer: { status: 401 }, code: 'TOKEN_REFUSED' },
    { answer: { body: 'something else' }, code: 'ANSWER_NOT_READABLE' },
  ])('keeps the stored rows and says $code after $answer', async ({ answer, code }) => {
    const app = await readOnce();
    github.intercept = () => answer;

    expect(await fetchSummary(app)).toEqual({
      numbers: '1',
      waiting: '',
      reasonsByNumber: { 1: '' },
      repositoryByName: {
        demo: { readAt: formatTime('13:00:00'), failure: prepareFailure({ code }) },
      },
    });
  });

  it('keeps its first time while the reason stays, and GitHub is asked again', async () => {
    const app = await readOnce();
    github.intercept = () => ({ status: 502 });
    await app.fetchQueue();
    github.requestList = [];
    setTime('13:10:00');

    expect(await fetchDemo(app)).toMatchObject({ failure: prepareFailure() });
    expect(github.requestList).toHaveLength(1);
  });

  it('has a new time with another reason', async () => {
    const app = await readOnce();
    github.intercept = () => ({ status: 502 });
    await app.fetchQueue();
    github.intercept = () => ({ status: 401 });
    setTime('13:10:00');

    expect(await fetchDemo(app)).toMatchObject({
      failure: prepareFailure({ code: 'TOKEN_REFUSED', since: '13:10:00' }),
    });
  });

  it('is forgotten when GitHub works again', async () => {
    const app = await readOnce();
    github.intercept = () => ({ status: 502 });
    await app.fetchQueue();
    github.intercept = () => undefined;
    setTime('13:05:10');

    expect(await fetchDemo(app)).toEqual({ readAt: formatTime('13:05:10'), failure: null });
  });

  it('changes nothing when it stops in the middle, and the next one has everything', async () => {
    const app = await readOnce();
    setPullList(
      preparePull({ number: 1, title: 'feat: new', updatedAt: '2026-12-24T13:01:00Z' }),
      preparePull({ number: 2 }),
    );
    github.intercept = ({ path }) => (path.includes('/2/files') ? { status: 500 } : undefined);
    const { dayList, repositoryList } = await app.fetchQueue();

    expect(dayList).toMatchObject([{ quietList: [{ number: 1, title: 'feat: change 1' }] }]);
    expect(repositoryList).toMatchObject([
      { readAt: formatTime('13:00:00'), failure: prepareFailure() },
    ]);

    github.intercept = () => undefined;

    expect(await fetchSummary(app)).toMatchObject({ numbers: '1 2' });
  });
});

describe('the limit of requests', () => {
  it.each([
    {
      name: 'its reset',
      headers: { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': formatReset('13:40:00') },
      end: '13:40:00',
      before: '13:39:00',
      after: '13:41:00',
    },
    {
      name: 'one minute when GitHub names no end',
      headers: { 'x-ratelimit-remaining': '4000', 'x-ratelimit-reset': formatReset('13:50:00') },
      end: '13:06:00',
      before: '13:05:59',
      after: '13:06:01',
    },
  ])('stops the requests until $name', async ({ headers, end, before, after }) => {
    const app = await readOnce();
    const body = { message: 'You have exceeded a secondary rate limit.' };
    github.intercept = () => ({ status: 403, headers, body });

    expect(await fetchSummary(app)).toMatchObject({
      numbers: '1',
      repositoryByName: {
        demo: { failure: { code: 'LIMIT_REACHED', limitEndsAt: formatTime(end) } },
      },
    });

    expect(await countRequests(app, before)).toBe(0);
    expect(await countRequests(app, after)).toBe(1);
  });
});

describe('one bad repository', () => {
  it.each([
    { name: 'not valid', config: { humans: 'owner' } },
    { name: 'without labels', config: { humans: ['owner'], riskyPaths: [] } },
    { name: 'without risky paths', config: { ...DEFAULT_CONFIG, riskyPaths: undefined } },
    { name: 'not JSON', config: '{' },
    { name: 'missing', config: null },
  ])('does not empty the other one when its config is $name', async ({ config }) => {
    setPullList(preparePull({ number: 1 }));
    github.repositoryByName.set('owner/other', { pullList: [preparePull({ number: 2 })], config });
    const app = await start({ repositoryNameList: ['demo', 'other'] });

    expect(await fetchSummary(app)).toMatchObject({
      numbers: '1',
      repositoryByName: {
        demo: { readAt: formatTime('13:00:00'), failure: null },
        other: {
          readAt: null,
          failure: prepareFailure({ code: 'CONFIG_NOT_READABLE', since: '13:00:00' }),
        },
      },
    });
  });

  it('has no access when GitHub does not find it', async () => {
    const app = await start();

    expect(await fetchDemo(app)).toEqual({
      readAt: null,
      failure: prepareFailure({ code: 'ACCESS_DENIED', since: '13:00:00' }),
    });
  });
});
