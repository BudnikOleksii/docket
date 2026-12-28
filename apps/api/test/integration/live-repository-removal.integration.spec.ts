import { EventEmitter, once } from 'node:events';
import { describe, expect, it } from 'vitest';

import type { LiveApp } from '../helpers/live-app';

import {
  fetchSummary,
  formatTime,
  HEAD,
  preparePull,
  prepareRiskyPull,
  setTime,
  useLiveQueue,
} from '../helpers/live-queue';
import { useIssueGitHub } from '../helpers/local-github';

const ITEM = 'owner/demo/1';
const ISSUE_NUMBER = 12;
const DONE = { status: 204, answer: undefined };

const { github, start, setPullList, queryRows } = useLiveQueue(useIssueGitHub());

const fetchQuestions = async (app: LiveApp, item = ITEM) => {
  const {
    item: { questionList },
  } = await app.fetchMergedItem(item);

  return questionList.map(({ isTicked, issueNumber }) => ({ isTicked, issueNumber }));
};

/** `owner/demo` #1 has two questions, and the first one has an issue. */
const startWithMark = async (): Promise<LiveApp> => {
  setPullList(preparePull({ number: 1, body: '- [ ] Q1\n- [ ] Q2' }));
  const app = await start();
  const { item } = await app.fetchMergedItem(ITEM);

  expect(await app.createIssue({ itemKey: item.questionList[0]?.key })).toMatchObject({
    status: 200,
  });

  return app;
};

const MARKED = [
  { isTicked: true, issueNumber: ISSUE_NUMBER },
  { isTicked: false, issueNumber: null },
];

/** Holds the first request for the open pull requests; the later ones get their answer at once. */
const holdOldReading = (end: { isBroken?: boolean }) => {
  const signals = new EventEmitter();
  const isReached = once(signals, 'reached');
  const isReleased = once(signals, 'released');
  github.intercept = ({ path }) => {
    if (!path.includes('/pulls?state=open')) {
      return undefined;
    }

    github.intercept = () => undefined;
    signals.emit('reached');

    return { ...end, until: isReleased };
  };

  return { isReached, release: () => signals.emit('released') };
};

/** The queue waits for a reading of `owner/demo` #1 that began before the repository was removed. */
const removeDuringReading = async (end: { isBroken?: boolean } = {}) => {
  setPullList(preparePull({ number: 1 }));
  const { isReached, release } = holdOldReading(end);
  const app = await start();
  const waitingList = [app.fetchQueue(), app.fetchItem(ITEM)] as const;
  await isReached;
  await app.removeRepository('owner/demo');

  return {
    app,
    finishReading: async () => {
      release();

      return Promise.all(waitingList);
    },
  };
};

const EMPTY_QUEUE = { repositoryList: [], waitingList: [], dayList: [] };

describe('a removal', () => {
  it('takes the items away, in any letter case, and sends nothing', async () => {
    setPullList(prepareRiskyPull());
    github.repositoryByName.set('owner/other', { pullList: [prepareRiskyPull({ number: 7 })] });
    const app = await start({ repositoryNameList: ['demo', 'other'] });

    expect(await fetchSummary(app)).toMatchObject({
      waiting: '5 APPROVAL_NEEDED, 7 APPROVAL_NEEDED',
    });

    github.requestList = [];

    expect(await app.removeRepository('OWNER/Demo')).toEqual(DONE);
    expect(await fetchSummary(app)).toEqual({
      waiting: '7 APPROVAL_NEEDED',
      numbers: '',
      reasonsByNumber: {},
      repositoryByName: { other: { readAt: formatTime('13:00:00'), failure: null } },
    });
    expect(await app.fetchItem('owner/demo/5')).toMatchObject({
      status: 404,
      item: { code: 'ITEM_NOT_KNOWN' },
    });
    expect(await app.approve({ headSha: HEAD })).toMatchObject({
      status: 404,
      answer: { code: 'ITEM_NOT_KNOWN' },
    });
    expect(github.requestList).toEqual([]);
  });

  it('of a repository that is not in the list changes nothing', async () => {
    const app = await start();

    expect(await app.removeRepository('owner/unknown')).toEqual(DONE);
    expect(await app.fetchRepositoryList()).toMatchObject({ repositoryList: [{ name: 'demo' }] });
  });

  it('during a reading leaves its repository out of every answer', async () => {
    const { app, finishReading } = await removeDuringReading();

    expect(await app.fetchQueue()).toEqual(EMPTY_QUEUE);
    expect(await finishReading()).toMatchObject([EMPTY_QUEUE, { status: 404 }]);
    expect(await app.fetchQueue()).toEqual(EMPTY_QUEUE);
    expect(await queryRows('select number from item_snapshot')).toEqual([]);
  });

  it.each([
    { name: 'ends', end: {} },
    { name: 'fails', end: { isBroken: true } },
  ])('and a new adding keep what the adding read when the old reading $name', async ({ end }) => {
    const { app, finishReading } = await removeDuringReading(end);
    setTime('13:00:10');
    setPullList(preparePull({ number: 2 }));

    expect(await app.addRepository('owner/demo')).toMatchObject({ status: 200 });

    const expected = {
      numbers: '2',
      repositoryByName: { demo: { readAt: formatTime('13:00:10'), failure: null } },
    };

    expect(await fetchSummary(app)).toMatchObject(expected);

    await finishReading();

    expect(await fetchSummary(app)).toMatchObject(expected);
  });
});

describe('what was marked', () => {
  it('is there again after a removal and an adding', async () => {
    const app = await startWithMark();
    await app.removeRepository('owner/demo');
    await app.addRepository('owner/demo');

    expect(await fetchQuestions(app)).toEqual(MARKED);
  });

  it('is there again when GitHub renamed the repository in between', async () => {
    const app = await startWithMark();
    await app.removeRepository('owner/demo');
    github.rename('owner/demo', 'owner/new');
    await app.addRepository('owner/new');

    expect(await fetchQuestions(app, 'owner/new/1')).toEqual(MARKED);
  });
});
