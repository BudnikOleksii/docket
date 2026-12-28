import { setTimeout as wait } from 'node:timers/promises';
import { describe, expect, it } from 'vitest';

import type { LiveApp } from '../helpers/live-app';

import { formatTime, preparePull, setTime, useLiveQueue } from '../helpers/live-queue';
import { prepareIssueWrite, useIssueGitHub } from '../helpers/local-github';

const ITEM = 'owner/demo/1';
const FIRST_NUMBER = 12;
const SHORT_TIMEOUT_MS = 300;
// Without a request that runs it takes a few milliseconds.
const CLOSE_MS = 200;
const LIMIT = {
  status: 403,
  headers: { 'retry-after': '600' },
  body: { message: 'You have exceeded a secondary rate limit.' },
};
const CREATION = prepareIssueWrite('Fix it', 'Broken.');
const BROKEN = { isBroken: true };

const { github, start, setPullList, queryRows } = useLiveQueue(useIssueGitHub());

/** `owner/demo` #1 has one question and is read already. */
const startWithQuestion = async (requestTimeoutMs?: number) => {
  setPullList(preparePull({ number: 1, body: '- [ ] Q1' }));
  const app = await start(requestTimeoutMs === undefined ? {} : { requestTimeoutMs });
  const { item } = await app.fetchMergedItem(ITEM);
  github.requestList = [];

  return { app, itemKey: item.questionList[0]?.key ?? '' };
};

const answerCreationWith = (answer: ReturnType<typeof github.intercept>): void => {
  github.intercept = ({ method }) => (method === 'POST' ? answer : undefined);
};

const prepareFailure = (gitHubFailureCode: string, issueState: string) => ({
  status: 502,
  answer: { code: 'GITHUB_FAILED', issueState, issueNumber: null, gitHubFailureCode },
});

const expectNothingMarked = async (app: LiveApp): Promise<void> => {
  const { item } = await app.fetchMergedItem(ITEM);

  expect(item.questionList).toMatchObject([{ isTicked: false, issueNumber: null }]);
};

const fetchResultList = async () => queryRows('select number, result from decision order by id');

describe('an issue that GitHub does not confirm', () => {
  it.each([
    { status: 401, code: 'TOKEN_REFUSED' },
    { status: 403, code: 'ACCESS_DENIED' },
    { status: 404, code: 'ACCESS_DENIED' },
    { status: 410, code: 'ANSWER_NOT_READABLE' },
    { status: 422, code: 'ANSWER_NOT_READABLE' },
  ])('is not created after the status $status: $code', async ({ status, code }) => {
    const { app, itemKey } = await startWithQuestion();
    answerCreationWith({ status, body: { message: 'No' } });

    expect(await app.createIssue({ itemKey })).toEqual(prepareFailure(code, 'NOT_CREATED'));
    expect(github.writeList).toEqual([CREATION]);

    await expectNothingMarked(app);
  });

  it.each([
    { name: 'the connection breaks', answer: BROKEN, code: 'GITHUB_NOT_ANSWERING' },
    { name: 'it answers 502', answer: { status: 502, body: {} }, code: 'GITHUB_NOT_ANSWERING' },
    {
      name: 'it does not answer in time',
      answer: { delayMs: 1000, body: {} },
      code: 'GITHUB_NOT_ANSWERING',
    },
    {
      name: 'it answers 201 without a number',
      answer: { status: 201, body: { title: 'Fix it' } },
      code: 'ANSWER_NOT_READABLE',
    },
  ])('is not known when $name, and is sent once', async ({ answer, code }) => {
    const { app, itemKey } = await startWithQuestion(SHORT_TIMEOUT_MS);
    answerCreationWith(answer);

    expect(await app.createIssue({ itemKey })).toEqual(prepareFailure(code, 'NOT_KNOWN'));
    expect(github.writeList).toEqual([CREATION]);

    await expectNothingMarked(app);
  });

  it('is not sent to the address of a redirect', async () => {
    const { app, itemKey } = await startWithQuestion();
    answerCreationWith({
      status: 307,
      headers: { location: `${github.baseUrl}/elsewhere` },
      body: {},
    });

    expect(await app.createIssue({ itemKey })).toEqual(
      prepareFailure('ANSWER_NOT_READABLE', 'NOT_CREATED'),
    );
    expect(github.pathList).not.toContain('/elsewhere');
  });

  it('is not sent again by a request that waited for it', async () => {
    const { app, itemKey } = await startWithQuestion();
    // Only the first one fails: a second creation would be a success.
    github.intercept = ({ method }) =>
      method === 'POST' && github.writeList.length === 1 ? { ...BROKEN, delayMs: 100 } : undefined;
    const answerList = await Promise.all([
      app.createIssue({ itemKey }),
      app.createIssue({ itemKey }),
    ]);
    const failure = prepareFailure('GITHUB_NOT_ANSWERING', 'NOT_KNOWN');

    expect(answerList).toEqual([failure, failure]);
    expect(github.writeList).toEqual([CREATION]);
    expect(await fetchResultList()).toEqual([
      { number: 1, result: 'GITHUB_FAILED' },
      { number: 1, result: 'GITHUB_FAILED' },
    ]);
  });
});

describe('the limit of requests', () => {
  it('sends nothing before its end', async () => {
    const { app, itemKey } = await startWithQuestion();
    setTime('13:05:00');
    github.intercept = () => LIMIT;
    await app.fetchQueue();
    github.intercept = () => undefined;
    github.requestList = [];
    setTime('13:09:00');

    expect(await app.createIssue({ itemKey })).toEqual(
      prepareFailure('LIMIT_REACHED', 'NOT_CREATED'),
    );
    expect(github.requestList).toEqual([]);
  });

  it('is kept for the queue when the creation meets it', async () => {
    const { app, itemKey } = await startWithQuestion();
    answerCreationWith(LIMIT);

    expect(await app.createIssue({ itemKey })).toEqual(
      prepareFailure('LIMIT_REACHED', 'NOT_CREATED'),
    );

    github.requestList = [];
    setTime('13:05:00');

    expect(await app.fetchQueue()).toMatchObject({
      repositoryList: [{ failure: { code: 'LIMIT_REACHED', limitEndsAt: formatTime('13:10:00') } }],
    });
    expect(github.requestList).toEqual([]);
  });
});

describe('the database', () => {
  it('that does not take the number makes it an answer with the number, and nothing is marked', async () => {
    const { app, itemKey } = await startWithQuestion();
    await queryRows('alter table created_issue add constraint no_number check (issue_number < 1)');

    try {
      expect(await app.createIssue({ itemKey })).toEqual({
        status: 500,
        answer: {
          code: 'NOT_STORED',
          issueState: 'CREATED',
          issueNumber: FIRST_NUMBER,
          gitHubFailureCode: null,
        },
      });
    } finally {
      await queryRows('alter table created_issue drop constraint no_number');
    }

    expect(await fetchResultList()).toEqual([{ number: 1, result: 'NOT_STORED' }]);

    await expectNothingMarked(app);
  });

  it('that does not take the attempt makes it an error before anything is sent', async () => {
    const { app, itemKey } = await startWithQuestion();
    await queryRows('alter table decision rename to decision_gone');

    try {
      expect(await app.createIssue({ itemKey })).toMatchObject({ status: 500 });
      expect(github.requestList).toEqual([]);
    } finally {
      await queryRows('alter table decision_gone rename to decision');
    }
  });
});

/** Asks the API to stop while GitHub holds the answer. */
const stopDuringCreation = async ({ app, itemKey }: { app: LiveApp; itemKey: string }) => {
  const { isReached, release } = github.holdAnswers('/issues');
  const creation = app.createIssue({ itemKey });
  await isReached;
  const closing = app.close().then(() => 'closed');
  const firstEnd = await Promise.race([closing, wait(CLOSE_MS, 'still running')]);
  const resultList = await fetchResultList();
  release();
  await closing;

  return { firstEnd, resultList, answer: await creation };
};

describe('the shutdown', () => {
  it('waits for a creation that runs, and its end is stored', async () => {
    const context = await startWithQuestion();

    expect(await stopDuringCreation(context)).toEqual({
      firstEnd: 'still running',
      resultList: [{ number: 1, result: 'UNFINISHED' }],
      answer: { status: 200, answer: { issueNumber: FIRST_NUMBER } },
    });
    expect(await fetchResultList()).toEqual([{ number: 1, result: 'CREATED' }]);
    expect(await queryRows('select issue_number from created_issue')).toEqual([
      { issue_number: FIRST_NUMBER },
    ]);
    expect(await queryRows('select item_key from seen_mark')).toEqual([
      { item_key: context.itemKey },
    ]);
  });
});
