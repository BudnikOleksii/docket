import { setTimeout as wait } from 'node:timers/promises';
import { Pool } from 'pg';
import { describe, expect, it, vi } from 'vitest';

import {
  fetchSummary,
  formatTime,
  preparePull,
  setTime,
  useLiveQueue,
} from '../helpers/live-queue';

const LONG_ANSWER_MS = 400;
const SHORT_WAIT_MS = 100;
const TWO_READINGS = 2;

const { github, start, setPullList, getDatabaseUrl } = useLiveQueue();

const queryRows = async (query: string): Promise<unknown[]> => {
  const pool = new Pool({ connectionString: getDatabaseUrl() });
  const { rows } = await pool.query(query);
  await pool.end();

  return rows;
};

describe('the first request', () => {
  it('reads what was merged in the window, by the rules of the recorded data', async () => {
    setPullList(
      preparePull({
        number: 1,
        fileNameList: ['docs/specs/queue/spec.md', 'apps/web/index.html'],
      }),
      preparePull({ number: 2, commentList: [] }),
      preparePull({ number: 3, mergedAt: null }),
      preparePull({ number: 4, mergedAt: '2026-12-10T10:00:00Z' }),
    );
    const app = await start();
    const { dayList, repositoryList } = await app.fetchQueue();

    expect(dayList).toMatchObject([
      {
        date: '2026-12-24',
        mergedCount: 2,
        rowList: [{ number: 2, reasonList: [{ code: 'MERGED_PAST_REVIEW' }] }, { number: 1 }],
        quietList: [],
      },
    ]);
    expect(dayList[0]?.rowList[1]).toEqual({
      repository: { owner: 'owner', name: 'demo' },
      number: 1,
      title: 'feat: change 1',
      url: 'https://github.com/owner/demo/pull/1',
      mergedAt: '2026-12-24T11:00:00Z',
      reasonList: [{ code: 'USER_CAN_NOTICE', capabilityList: ['queue'] }],
    });
    expect(repositoryList).toEqual([
      { owner: 'owner', name: 'demo', readAt: formatTime('13:00:00'), failure: null },
    ]);
  });

  it('reads once when a second one comes at the same time', async () => {
    setPullList(preparePull({ number: 1 }), preparePull({ number: 2 }));
    const app = await start();
    const [first, second] = await Promise.all([fetchSummary(app), fetchSummary(app)]);

    expect(first.numbers).toBe('1 2');
    expect(second).toEqual(first);
    expect(new Set(github.pathList).size).toBe(github.pathList.length);
  });

  it('names the repository without a time while a long first reading goes on', async () => {
    setPullList(preparePull({ number: 1 }));
    github.intercept = () => ({ delayMs: LONG_ANSWER_MS });
    const app = await start({ maxWaitMs: SHORT_WAIT_MS });

    expect(await app.fetchQueue()).toEqual({
      repositoryList: [{ owner: 'owner', name: 'demo', readAt: null, failure: null }],
      waitingList: [],
      dayList: [],
    });
  });
});

describe('stored data', () => {
  it('stays as it is while nobody asks for the queue', async () => {
    setPullList(preparePull({ number: 1 }));
    const app = await start();

    expect(github.requestList).toEqual([]);

    await app.fetchQueue();
    github.requestList = [];
    setTime('14:00:00');
    await app.fetchPath({ path: '/api/health' });
    await wait(SHORT_WAIT_MS);

    expect(github.requestList).toEqual([]);
  });

  it.each([
    { time: '13:01:00', numbers: '1', isAsked: false },
    { time: '13:01:01', numbers: '1 2', isAsked: true },
  ])('of 13:00:00 gives "$numbers" at $time', async ({ time, numbers, isAsked }) => {
    setPullList(preparePull({ number: 1 }));
    const app = await start();
    await app.fetchQueue();
    github.requestList = [];
    setPullList(preparePull({ number: 1 }), preparePull({ number: 2 }));
    setTime(time);

    expect(await fetchSummary(app)).toMatchObject({ numbers });
    expect(github.requestList.length > 0).toBe(isAsked);
  });

  it('is the answer while a long reading goes on, and the new data comes after it', async () => {
    setPullList(preparePull({ number: 1 }));
    const firstApp = await start();
    const { repositoryByName } = await fetchSummary(firstApp);
    const app = await start({ maxWaitMs: SHORT_WAIT_MS });
    setPullList(preparePull({ number: 1 }), preparePull({ number: 2 }));
    github.intercept = () => ({ delayMs: LONG_ANSWER_MS });
    setTime('13:05:00');

    expect(await fetchSummary(app)).toMatchObject({ numbers: '1', repositoryByName });

    await vi.waitFor(
      async () => {
        expect(await fetchSummary(app)).toMatchObject({
          numbers: '1 2',
          repositoryByName: { demo: { readAt: formatTime('13:05:00'), failure: null } },
        });
      },
      { timeout: 5000 },
    );
  });

  it('survives a restart', async () => {
    setPullList(preparePull({ number: 1 }));
    const firstApp = await start();
    const firstQueue = await firstApp.fetchQueue();
    github.requestList = [];
    setTime('13:00:30');
    const app = await start();

    expect(await app.fetchQueue()).toEqual(firstQueue);
    expect(github.requestList).toEqual([]);
  });

  it('is read again when an older version stored it in another form', async () => {
    setPullList(preparePull({ number: 1 }));
    const app = await start();
    const firstQueue = await app.fetchQueue();
    await queryRows(`update item_snapshot set answers = '{"version": 0}'`);

    expect(await app.fetchQueue()).toEqual(firstQueue);
    expect(github.pathList.filter((path) => path.includes('/files'))).toHaveLength(TWO_READINGS);
  });

  it('drops a pull request that left the window', async () => {
    setPullList(preparePull({ number: 1, mergedAt: '2026-12-16T13:01:00Z' }));
    const app = await start();
    await app.fetchQueue();

    expect(await queryRows('select number from item_snapshot')).toEqual([{ number: 1 }]);

    setTime('13:05:00');
    await app.fetchQueue();

    expect(await queryRows('select number from item_snapshot')).toEqual([]);
  });
});

describe('the end of the API', () => {
  it('stops a running reading and saves no failure', async () => {
    setPullList(preparePull({ number: 1 }));
    github.intercept = () => ({ delayMs: LONG_ANSWER_MS });
    const app = await start({ maxWaitMs: SHORT_WAIT_MS });
    await app.fetchQueue();
    await app.close();
    const pathList = [...github.pathList];
    await wait(LONG_ANSWER_MS);

    expect(github.pathList).toEqual(pathList);
    expect(await queryRows('select read_at, failure_code from repository')).toEqual([
      { read_at: null, failure_code: null },
    ]);
  });
});
