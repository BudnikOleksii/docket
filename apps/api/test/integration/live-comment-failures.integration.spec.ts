import { describe, expect, it } from 'vitest';

import { fetchWaiting } from '../helpers/approval';
import { getIssue, setStoppedIssue, TEXT } from '../helpers/comment';
import { formatTime, setTime, useLiveQueue } from '../helpers/live-queue';
import {
  DEFAULT_CONFIG,
  prepareCommentWrite,
  RESUMPTION,
  useAnswerableGitHub,
} from '../helpers/local-github';

const LIMIT = {
  status: 403,
  headers: { 'retry-after': '600' },
  body: { message: 'You have exceeded a secondary rate limit.' },
};
const FORBIDDEN = { status: 403, body: { message: 'Resource not accessible' } };
const REQUEST = { body: TEXT, resume: true };
const COMMENT = prepareCommentWrite(TEXT);

const { github, start, queryRows } = useLiveQueue(useAnswerableGitHub());

const prepareFailure = (gitHubFailureCode: string, commentState: string, labelState: string) => ({
  status: 502,
  answer: { code: 'GITHUB_FAILED', commentState, labelState, gitHubFailureCode },
});

const fetchResultList = async () => queryRows('select number, result from decision order by id');

describe('the comment', () => {
  it.each([
    { name: 'is refused', answer: FORBIDDEN, code: 'ACCESS_DENIED', state: 'NOT_POSTED' },
    {
      name: 'gets no answer',
      answer: { isBroken: true },
      code: 'GITHUB_NOT_ANSWERING',
      state: 'NOT_KNOWN',
    },
    {
      name: 'gets 502',
      answer: { status: 502, body: {} },
      code: 'GITHUB_NOT_ANSWERING',
      state: 'NOT_KNOWN',
    },
    {
      name: 'gets 201 without a comment',
      answer: { status: 201, body: { message: 'fine' } },
      code: 'ANSWER_NOT_READABLE',
      state: 'NOT_KNOWN',
    },
    {
      name: 'gets 202',
      answer: { status: 202, body: {} },
      code: 'ANSWER_NOT_READABLE',
      state: 'NOT_KNOWN',
    },
  ])('$name: it is sent once, and the label stays', async ({ answer, code, state }) => {
    setStoppedIssue(github);
    github.intercept = ({ method }) => (method === 'POST' ? answer : undefined);
    const app = await start();

    expect(await app.comment(REQUEST)).toEqual(prepareFailure(code, state, 'SET'));
    expect(github.writeList).toEqual([COMMENT]);
    expect(await fetchWaiting(app)).toBe('6 AGENT_STOPPED');
    expect(await fetchResultList()).toEqual([{ number: 6, result: 'GITHUB_FAILED' }]);
  });

  it('is not sent to the address of a redirect', async () => {
    setStoppedIssue(github);
    github.intercept = ({ method }) =>
      method === 'POST'
        ? { status: 307, headers: { location: `${github.baseUrl}/elsewhere` }, body: [] }
        : undefined;
    const app = await start();

    expect(await app.comment(REQUEST)).toEqual(
      prepareFailure('ANSWER_NOT_READABLE', 'NOT_POSTED', 'SET'),
    );
    expect(github.pathList).not.toContain('/elsewhere');
  });

  it('is not sent when GitHub cannot be read', async () => {
    setStoppedIssue(github);
    github.intercept = () => ({ isBroken: true });
    const app = await start();

    expect(await app.comment(REQUEST)).toEqual(
      prepareFailure('GITHUB_NOT_ANSWERING', 'NOT_POSTED', 'NOT_KNOWN'),
    );
    expect(github.writeList).toEqual([]);
  });

  it('does not count when the token belongs to another login, so the label stays', async () => {
    setStoppedIssue(github);
    github.tokenLogin = 'stranger';
    const app = await start();

    expect(await app.comment(REQUEST)).toEqual({
      status: 409,
      answer: {
        code: 'COMMENT_NOT_VALID',
        commentState: 'POSTED',
        labelState: 'SET',
        gitHubFailureCode: null,
      },
    });
    expect(github.writeList).toEqual([COMMENT]);
  });
});

describe('the label', () => {
  it.each([
    { name: 'is not removed', answer: FORBIDDEN, code: 'ACCESS_DENIED', state: 'SET' },
    {
      name: 'gets no answer',
      answer: { isBroken: true },
      code: 'GITHUB_NOT_ANSWERING',
      state: 'NOT_KNOWN',
    },
    {
      name: 'is still in the answer',
      answer: { status: 200, body: [{ name: 'Needs Human' }] },
      code: 'ANSWER_NOT_READABLE',
      state: 'SET',
    },
  ])('$name: the comment is posted, and the issue waits', async ({ answer, code, state }) => {
    setStoppedIssue(github);
    github.intercept = ({ method }) => (method === 'DELETE' ? answer : undefined);
    const app = await start();

    expect(await app.comment(REQUEST)).toEqual(prepareFailure(code, 'POSTED', state));
    expect(github.writeList).toEqual([COMMENT, RESUMPTION]);
    expect(getIssue(github).commentList).toHaveLength(1);
    expect(await fetchWaiting(app)).toBe('6 AGENT_STOPPED');
  });

  it.each(['', '.', '..'])('has the name %j: nothing is sent', async (needsHuman) => {
    setStoppedIssue(github);
    github.repositoryByName.set('owner/demo', {
      pullList: [],
      issueList: [{ number: 6, updatedAt: '2026-12-24T11:00:00Z' }],
      config: { ...DEFAULT_CONFIG, labels: { ...DEFAULT_CONFIG.labels, needsHuman } },
    });
    const app = await start();

    expect(await app.comment(REQUEST)).toMatchObject({
      status: 502,
      answer: { gitHubFailureCode: 'CONFIG_NOT_READABLE', commentState: 'NOT_POSTED' },
    });
    expect(github.writeList).toEqual([]);
  });
});

describe('the limit of requests', () => {
  it('sends nothing before its end', async () => {
    setStoppedIssue(github);
    github.intercept = () => LIMIT;
    const app = await start();
    await app.fetchQueue();
    github.intercept = () => undefined;
    github.requestList = [];
    setTime('13:09:00');

    expect(await app.comment(REQUEST)).toEqual(
      prepareFailure('LIMIT_REACHED', 'NOT_POSTED', 'NOT_KNOWN'),
    );
    expect(github.requestList).toEqual([]);
  });

  it('is kept for the queue when an answer meets it', async () => {
    setStoppedIssue(github);
    const app = await start();
    await app.fetchQueue();
    github.intercept = ({ method }) => (method === 'DELETE' ? LIMIT : undefined);

    expect(await app.comment(REQUEST)).toEqual(prepareFailure('LIMIT_REACHED', 'POSTED', 'SET'));

    github.requestList = [];
    setTime('13:05:00');

    expect(await app.fetchQueue()).toMatchObject({
      repositoryList: [{ failure: { code: 'LIMIT_REACHED', limitEndsAt: formatTime('13:10:00') } }],
    });
    expect(github.requestList).toEqual([]);
  });
});

describe('the record of the attempts', () => {
  it('comes before the first request: without the database nothing is sent', async () => {
    setStoppedIssue(github);
    const app = await start();
    await queryRows('alter table decision rename to decision_gone');

    try {
      expect(await app.comment(REQUEST)).toMatchObject({ status: 500 });
      expect(github.requestList).toEqual([]);
    } finally {
      await queryRows('alter table decision_gone rename to decision');
    }
  });

  it('is not finished while an attempt runs, and the shutdown waits for it', async () => {
    setStoppedIssue(github);
    const app = await start();
    const { isReached, release } = github.holdAnswers('/contents/');
    const answer = app.comment(REQUEST);
    await isReached;

    expect(await fetchResultList()).toEqual([{ number: 6, result: 'UNFINISHED' }]);

    release();
    await Promise.all([app.close(), answer]);

    expect(await answer).toMatchObject({ status: 200 });
    expect(await fetchResultList()).toEqual([{ number: 6, result: 'POSTED' }]);
  });
});
