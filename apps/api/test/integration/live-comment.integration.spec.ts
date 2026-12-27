import { describe, expect, it } from 'vitest';

import { fetchWaiting, PULL_NUMBER, setApprovablePull } from '../helpers/approval';
import { getIssue, POSTED, RESUMED, setQuestion, setStoppedIssue, TEXT } from '../helpers/comment';
import {
  HEAD,
  prepareReview,
  prepareRiskyPull,
  setTime,
  useLiveQueue,
} from '../helpers/live-queue';
import {
  ADDITION,
  prepareCommentWrite,
  RESUMPTION,
  useDecidableGitHub,
} from '../helpers/local-github';

const PULL = 'owner/demo/5';
const MAX_LENGTH = 65_536;
const EMOJI = '\u{1F44D}';
const STOPPED_LABEL = {
  labelNameList: ['needs human'],
  labelEventList: [{ labelName: 'needs human', createdAt: '2026-12-24T11:00:00Z' }],
};
const FORBIDDEN = { status: 403, body: { message: 'Resource not accessible' } };
// The start of the SHA-256 of "abc", the text of B1.
const DEVIATION = {
  body: '<!-- afk:role=team-lead agent=team-lead-1 kind=deviation item=B1 of=ba7816bf8f01 -->\nWhy.',
  createdAt: '2026-12-24T13:00:05Z',
};
const COMMENT_OF_OWNER = { body: 'Accept.', createdAt: '2026-12-24T12:00:00Z' };

const { github, start, queryRows } = useLiveQueue(useDecidableGitHub());

const fetchResultList = async () =>
  queryRows('select kind, number, head_sha, result from decision order by id');

const addReview = (createdAt: string): void => {
  const pull = github.getPull(PULL_NUMBER);
  pull.commentList = [...(pull.commentList ?? []), prepareReview({ verdict: 'pass', createdAt })];
  pull.updatedAt = createdAt;
};

const removeLabelWithoutAnswer: typeof github.intercept = ({ method }) => {
  if (method !== 'DELETE') {
    return undefined;
  }

  getIssue(github).labelNameList = [];

  return { isBroken: true };
};

/** The agent goes on and writes it after the answer of the owner, which closes the ones before. */
const addDeviation = (): void => {
  const story = getIssue(github);
  story.commentList = [...(story.commentList ?? []), DEVIATION];
  story.updatedAt = DEVIATION.createdAt;
};

/** The story #6 of the pull request #5 has its answer, but Docket does not know that its label is gone. */
const startWithAnsweredStory = async () => {
  setStoppedIssue(github, { body: '## Behaviour\n\n1. abc\n' }, [
    prepareRiskyPull({ branch: 'DOCKET-6/x', fileNameList: [], ...STOPPED_LABEL }),
  ]);
  const app = await start();
  await app.fetchQueue();
  github.intercept = removeLabelWithoutAnswer;
  await app.comment({ body: TEXT, resume: true });

  return app;
};

describe('an answer to an issue', () => {
  it('posts the exact text and then removes the label', async () => {
    setStoppedIssue(github, { labelNameList: ['ready', 'needs human'] });
    const app = await start();

    expect(await app.comment({ body: TEXT, resume: true })).toEqual(RESUMED);
    expect(github.writeList).toEqual([prepareCommentWrite(TEXT), RESUMPTION]);
    expect(getIssue(github).labelNameList).toEqual(['ready']);
    expect(await fetchResultList()).toEqual([
      { kind: 'COMMENT', number: 6, head_sha: null, result: 'POSTED' },
    ]);
  });

  it('leaves the label of a question', async () => {
    setQuestion(github);
    const app = await start();

    expect(await fetchWaiting(app)).toBe('6 QUESTION_TO_ANSWER');
    expect(await app.comment({ body: TEXT, resume: false })).toEqual(POSTED);
    expect(github.writeList).toEqual([prepareCommentWrite(TEXT)]);
    expect(getIssue(github).labelNameList).toEqual(['needs input']);
    expect(await fetchWaiting(app)).toBe('');
  });

  it('is a success when somebody removes the label right after the comment', async () => {
    setStoppedIssue(github);
    github.changeAfterRequest({ method: 'POST', rest: 'issues/6/comments' }, () => {
      Object.assign(getIssue(github), { labelNameList: [] });
    });
    const app = await start();

    expect(await app.comment({ body: TEXT, resume: true })).toEqual(RESUMED);
    expect(github.writeList).toEqual([prepareCommentWrite(TEXT), RESUMPTION]);
  });

  it('removes nothing when the label was gone before the comment', async () => {
    setStoppedIssue(github, { labelNameList: [] });
    const app = await start();

    expect(await app.comment({ body: TEXT, resume: true })).toEqual(RESUMED);
    expect(github.writeList).toEqual([prepareCommentWrite(TEXT)]);
  });
});

describe('a comment on a pull request', () => {
  it('leaves the label, and is refused with `resume`', async () => {
    github.repositoryByName.set('owner/demo', {
      pullList: [prepareRiskyPull({ commentList: [], ...STOPPED_LABEL })],
    });
    const app = await start();

    expect(await app.comment({ item: PULL, body: TEXT, resume: false })).toEqual(POSTED);
    expect(await app.comment({ item: PULL, body: TEXT, resume: true })).toEqual({
      status: 409,
      answer: {
        code: 'NOT_AN_ISSUE',
        commentState: 'NOT_POSTED',
        labelState: 'SET',
        gitHubFailureCode: null,
      },
    });
    expect(github.writeList).toEqual([prepareCommentWrite(TEXT, PULL_NUMBER)]);
    expect(github.getPull(PULL_NUMBER).labelNameList).toEqual(['needs human']);
  });

  it('takes the card away', async () => {
    setApprovablePull(github);
    const app = await start();

    expect(await fetchWaiting(app)).toBe('5 APPROVAL_NEEDED');
    expect(await app.comment({ item: PULL, body: TEXT, resume: false })).toEqual(POSTED);
    expect(await fetchWaiting(app)).toBe('');
  });

  it('keeps the reason on the page, and does not stop an approval', async () => {
    setApprovablePull(github);
    const app = await start();
    await app.comment({ item: PULL, body: TEXT, resume: false });

    expect(await app.fetchItem(PULL)).toMatchObject({
      item: { reason: { code: 'APPROVAL_NEEDED' } },
    });
    expect(await app.approve({ headSha: HEAD })).toMatchObject({ status: 200 });
    expect(github.writeList).toEqual([prepareCommentWrite(TEXT, PULL_NUMBER), ADDITION]);
  });

  it('brings the card back with the next review', async () => {
    github.repositoryByName.set('owner/demo', { pullList: [prepareRiskyPull()] });
    const app = await start();
    await app.comment({ item: PULL, body: TEXT, resume: false });
    setTime('13:05:00');

    expect(await fetchWaiting(app)).toBe('');

    addReview('2026-12-24T13:06:00Z');
    setTime('13:10:00');

    expect(await fetchWaiting(app)).toBe('5 APPROVAL_NEEDED');
  });
});

describe('what cannot be answered', () => {
  it.each([
    { item: 'owner/demo/7', status: 409, code: 'CLOSED', labelState: 'NOT_SET' },
    { item: 'owner/demo/8', status: 409, code: 'CLOSED', labelState: 'NOT_SET' },
    { item: 'owner/demo/999', status: 404, code: 'ITEM_NOT_KNOWN', labelState: 'NOT_KNOWN' },
    { item: 'owner/demo/abc', status: 404, code: 'ITEM_NOT_KNOWN', labelState: 'NOT_KNOWN' },
    { item: 'owner/other/6', status: 404, code: 'ITEM_NOT_KNOWN', labelState: 'NOT_KNOWN' },
  ])('is $item with $code', async ({ item, status, code, labelState }) => {
    const updatedAt = '2026-12-24T11:00:00Z';
    github.repositoryByName.set('owner/demo', {
      pullList: [{ number: 8, updatedAt, mergedAt: updatedAt }],
      issueList: [{ number: 7, updatedAt, isOpen: false }],
    });
    const app = await start();

    expect(await app.comment({ item, body: TEXT, resume: false })).toEqual({
      status,
      answer: { code, commentState: 'NOT_POSTED', labelState, gitHubFailureCode: null },
    });
    expect(github.writeList).toEqual([]);
  });

  it.each([
    { name: 'was deleted', answer: { status: 410, body: { message: 'This issue was deleted' } } },
    {
      name: 'moved to another repository',
      answer: { status: 301, headers: { location: '/repos/owner/other/issues/60' }, body: {} },
    },
  ])('is an issue that $name, also without a text', async ({ answer }) => {
    setStoppedIssue(github);
    github.repositoryByName.set('owner/other', {
      pullList: [],
      issueList: [{ number: 60, updatedAt: '2026-12-24T11:00:00Z' }],
    });
    github.intercept = ({ path }) => (path.endsWith('/demo/issues/6') ? answer : undefined);
    const app = await start();

    expect(await app.comment({ body: null, resume: true })).toMatchObject({
      status: 404,
      answer: { code: 'ITEM_NOT_KNOWN' },
    });
    expect(github.writeList).toEqual([]);
  });

  it.each<{ name: string; body: unknown; resume?: unknown }>([
    { name: 'a marker', body: '<!-- afk:role=x -->', resume: true },
    { name: 'a marker after an empty line', body: '\n\n  <!-- afk:', resume: true },
    { name: 'nothing', body: '', resume: true },
    { name: 'only spaces', body: ' \n\r\n ', resume: true },
    { name: 'only U+200B', body: '\u200B', resume: true },
    { name: 'too many characters', body: 'a'.repeat(MAX_LENGTH + 1), resume: true },
    { name: 'too many emoji', body: EMOJI.repeat(MAX_LENGTH / EMOJI.length + 1), resume: true },
    { name: 'no `resume`', body: TEXT },
    { name: 'nothing to do', body: null, resume: false },
  ])('gets 400 with $name, and is no attempt', async ({ body, resume }) => {
    setStoppedIssue(github);
    const app = await start();

    expect(await app.comment({ body, resume })).toMatchObject({ status: 400 });
    expect(github.requestList).toEqual([]);
    expect(await fetchResultList()).toEqual([]);
  });

  it('gets 403 from a page of another origin', async () => {
    setStoppedIssue(github);
    const app = await start();
    const { status } = await app.fetchPath({
      path: '/api/items/owner/demo/6/comments',
      method: 'POST',
      headers: { ...app.getWritingHeaders(), origin: 'https://example.com' },
      body: JSON.stringify({ body: TEXT, resume: true }),
    });

    expect(status).toBe(FORBIDDEN.status);
    expect(github.requestList).toEqual([]);
    expect(await fetchResultList()).toEqual([]);
  });

  it.each([
    { name: 'a marker in its second sentence', body: 'Yes. <!-- afk: is a marker.' },
    { name: 'another comment of HTML at its start', body: '<!-- note --> Yes.' },
    { name: 'as many Cyrillic letters as GitHub takes', body: 'я'.repeat(MAX_LENGTH) },
  ])('is not a text with $name', async ({ body }) => {
    setStoppedIssue(github);
    const app = await start();

    expect(await app.comment({ body, resume: true })).toEqual(RESUMED);
    expect(getIssue(github).commentList?.map((comment) => comment.body)).toEqual([body]);
  });
});

describe('a request without a text', () => {
  it('removes the label after an attempt that only posted the comment', async () => {
    setStoppedIssue(github);
    github.intercept = ({ method }) => (method === 'DELETE' ? FORBIDDEN : undefined);
    const app = await start();
    await app.comment({ body: TEXT, resume: true });
    github.intercept = () => undefined;

    expect(await app.comment({ body: null, resume: true })).toEqual(RESUMED);
    expect(github.writeList).toEqual([prepareCommentWrite(TEXT), RESUMPTION, RESUMPTION]);
    expect(getIssue(github).commentList).toHaveLength(1);
    expect(await fetchWaiting(app)).toBe('');
    expect(await fetchResultList()).toMatchObject([
      { result: 'GITHUB_FAILED' },
      { result: 'RESUMED' },
    ]);
  });

  it('is a success when GitHub had removed the label without an answer', async () => {
    setStoppedIssue(github);
    const app = await start();
    await app.fetchQueue();
    github.intercept = removeLabelWithoutAnswer;

    expect(await app.comment({ body: TEXT, resume: true })).toMatchObject({
      answer: { commentState: 'POSTED', labelState: 'NOT_KNOWN' },
    });
    // Until a reading says otherwise.
    expect(await fetchWaiting(app)).toBe('6 AGENT_STOPPED');
    expect(await app.comment({ body: null, resume: true })).toEqual(RESUMED);
    expect(github.writeList).toEqual([prepareCommentWrite(TEXT), RESUMPTION]);
    expect(await fetchWaiting(app)).toBe('');
  });

  it('keeps the comments of a story that has a pull request', async () => {
    const app = await startWithAnsweredStory();
    addDeviation();
    setTime('13:00:10');

    expect(await app.comment({ body: null, resume: true })).toEqual(RESUMED);

    github.requestList = [];

    expect(await app.fetchIssue('owner/demo/6')).toMatchObject({
      item: { deviationList: [{ id: 'B1', text: 'abc', reason: 'Why.' }] },
    });
    expect(await app.fetchItem(PULL)).toMatchObject({
      item: { reason: { code: 'AGENT_STOPPED', itemIdList: ['B1'] } },
    });
    // So both pages show what the attempt stored.
    expect(github.requestList).toEqual([]);
  });

  it.each([{ commentList: [COMMENT_OF_OWNER] }, { commentList: [] }])(
    'is a success when the owner removed the label on GitHub, whatever the comments are',
    async ({ commentList }) => {
      setStoppedIssue(github, { commentList });
      const app = await start();

      expect(await fetchWaiting(app)).toBe('6 AGENT_STOPPED');

      Object.assign(getIssue(github), { labelNameList: [] });

      expect(await app.comment({ body: null, resume: true })).toEqual(RESUMED);
      expect(github.writeList).toEqual([]);
      expect(await fetchWaiting(app)).toBe('');
    },
  );

  it.each([
    {
      name: 'the agent stopped after it',
      commentList: [{ ...COMMENT_OF_OWNER, createdAt: '2026-12-24T10:00:00Z' }],
    },
    { name: 'there is none', commentList: [] },
    { name: 'it is of an agent', commentList: [{ ...COMMENT_OF_OWNER, body: '<!-- afk:x -->' }] },
    {
      name: 'it is of a stranger',
      commentList: [{ ...COMMENT_OF_OWNER, authorLogin: 'stranger' }],
    },
  ])('needs a comment of the owner: $name', async ({ commentList }) => {
    setStoppedIssue(github, { commentList });
    const app = await start();

    expect(await app.comment({ body: null, resume: true })).toEqual({
      status: 409,
      answer: {
        code: 'NOT_ANSWERED',
        commentState: 'NOT_POSTED',
        labelState: 'SET',
        gitHubFailureCode: null,
      },
    });
    expect(github.writeList).toEqual([]);
  });
});

describe('the card after an answer', () => {
  it('is gone within the minute, without a request to GitHub', async () => {
    setStoppedIssue(github);
    const app = await start();

    expect(await fetchWaiting(app)).toBe('6 AGENT_STOPPED');

    setTime('13:00:10');
    await app.comment({ body: TEXT, resume: true });
    github.requestList = [];

    expect(await fetchWaiting(app)).toBe('');
    expect(github.requestList).toEqual([]);
  });

  it('is gone when GitHub stops answering', async () => {
    setStoppedIssue(github);
    const app = await start();
    await app.fetchQueue();
    setTime('13:05:00');
    await app.comment({ body: TEXT, resume: true });
    github.intercept = () => ({ isBroken: true });

    expect(await fetchWaiting(app)).toBe('');
  });

  it('stays after a comment without `resume`, because the agent is still stopped', async () => {
    setStoppedIssue(github);
    const app = await start();

    expect(await app.comment({ body: TEXT, resume: false })).toEqual(POSTED);
    expect(github.writeList).toEqual([prepareCommentWrite(TEXT)]);
    expect(await fetchWaiting(app)).toBe('6 AGENT_STOPPED');
  });

  it('does not come back with a reading that began before the comment', async () => {
    setStoppedIssue(github);
    const app = await start();
    const { isReached, release } = github.holdAnswers('pulls?state=closed');
    const waitingAfterReading = fetchWaiting(app);
    await isReached;
    setTime('13:00:01');
    const answer = await app.comment({ body: TEXT, resume: true });
    release();

    expect({ answer, waiting: await waitingAfterReading }).toEqual({
      answer: RESUMED,
      waiting: '',
    });
  });

  it('is computed from the next reading again, also when the comment was deleted', async () => {
    setQuestion(github);
    const app = await start();
    await app.fetchQueue();
    await app.comment({ body: TEXT, resume: false });

    expect(await fetchWaiting(app)).toBe('');

    Object.assign(getIssue(github), {
      commentList: [],
      updatedAt: '2026-12-24T13:02:00Z',
    });
    setTime('13:05:00');

    expect(await fetchWaiting(app)).toBe('6 QUESTION_TO_ANSWER');
  });

  it('is the one of the pull request again when its story is answered', async () => {
    setQuestion(github, [prepareRiskyPull({ branch: 'DOCKET-6/x' })]);
    const app = await start();
    await app.fetchQueue();
    await app.comment({ body: TEXT, resume: false });

    expect(await fetchWaiting(app)).toBe('5 APPROVAL_NEEDED');
  });
});
