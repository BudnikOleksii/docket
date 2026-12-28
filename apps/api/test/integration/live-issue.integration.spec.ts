import { EventEmitter, once } from 'node:events';
import { setTimeout as wait } from 'node:timers/promises';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { LiveApp } from '../helpers/live-app';

import { RepositoryListRepository } from '../../src/modules/github/repository-list.repository';
import { preparePull, setTime, useLiveQueue } from '../helpers/live-queue';
import { prepareIssueWrite, useIssueGitHub } from '../helpers/local-github';

const ITEM = 'owner/demo/1';
const SECOND_ITEM = 'owner/demo/2';
const TITLE = ' Fix "it" ';
const TEXT = '  Broken.\r\n\r\n**See** #5. ';
const FIRST_NUMBER = 12;
const OK = 200;
const LOOKUP_MS = 300;
const CONFLICT = 409;
const MAX_TITLE_LENGTH = 256;
const MAX_TEXT_LENGTH = 65_536;
const NOT_CREATED = { issueState: 'NOT_CREATED', issueNumber: null, gitHubFailureCode: null };

const { github, start, setPullList, queryRows } = useLiveQueue(useIssueGitHub());

const prepareCreated = (issueNumber: number) => ({ status: 200, answer: { issueNumber } });

/** `owner/demo` has the rows #1 and #2 without questions; `start` has read them. */
const startWithRows = async (): Promise<LiveApp> => {
  setPullList(
    preparePull({ number: 1, commentList: [] }),
    preparePull({ number: 2, commentList: [] }),
  );

  return startAndRead();
};

/** `owner/demo` #1 has the questions Q1 and Q2. */
const startWithQuestions = async (): Promise<{ app: LiveApp; keyList: string[] }> => {
  setPullList(preparePull({ number: 1, body: '- [ ] Q1\n- [ ] Q2' }));
  const app = await startAndRead();
  const { item } = await app.fetchMergedItem(ITEM);

  return { app, keyList: item.questionList.map(({ key }) => key) };
};

const startAndRead = async (): Promise<LiveApp> => {
  const app = await start();
  await app.fetchQueue();
  github.requestList = [];

  return app;
};

const fetchQuestions = async (app: LiveApp) => {
  const { item } = await app.fetchMergedItem(ITEM);

  return item.questionList.map(({ isTicked, issueNumber }) => ({ isTicked, issueNumber }));
};

const fetchDecisionList = async () =>
  queryRows('select kind, number, head_sha, result from decision order by id');

const readTables = async () => [
  await queryRows('select * from decision'),
  await queryRows('select * from seen_mark'),
  await queryRows('select * from created_issue'),
];

describe('an issue from a question', () => {
  it('has exactly the title and the text, is the only request, and ticks its question', async () => {
    const { app, keyList } = await startWithQuestions();
    const [itemKey] = keyList;

    expect(await app.createIssue({ itemKey, title: TITLE, body: TEXT })).toEqual(
      prepareCreated(FIRST_NUMBER),
    );
    expect(github.pathList).toHaveLength(1);
    expect(github.writeList).toEqual([prepareIssueWrite(TITLE, TEXT)]);
    expect(github.findItem(FIRST_NUMBER)?.labelNameList).toBeUndefined();
    expect(await fetchQuestions(app)).toEqual([
      { isTicked: true, issueNumber: FIRST_NUMBER },
      { isTicked: false, issueNumber: null },
    ]);
    expect(await fetchDecisionList()).toEqual([
      { kind: 'ISSUE', number: 1, head_sha: null, result: 'CREATED' },
    ]);
  });

  it('leaves a tick that was there', async () => {
    const { app, keyList } = await startWithQuestions();
    const [itemKey = ''] = keyList;
    await app.markSeen({ itemKey });

    expect(await app.createIssue({ itemKey })).toEqual(prepareCreated(FIRST_NUMBER));
    expect(await fetchQuestions(app)).toMatchObject([{ isTicked: true }, { isTicked: false }]);
  });

  it('is one of two when both questions get one at the same time', async () => {
    const { app, keyList } = await startWithQuestions();
    const answerList = await Promise.all(
      keyList.map(async (itemKey) => app.createIssue({ itemKey })),
    );

    expect(answerList).toMatchObject([{ status: 200 }, { status: 200 }]);
    expect(github.writeList).toHaveLength(keyList.length);

    const questionList = await fetchQuestions(app);

    expect(questionList.every(({ isTicked }) => isTicked)).toBe(true);
    expect(new Set(questionList.map(({ issueNumber }) => issueNumber))).toEqual(
      new Set([FIRST_NUMBER, FIRST_NUMBER + 1]),
    );
  });
});

describe('an issue from a row without questions', () => {
  it('marks the row, however old the data is, and GitHub is not read', async () => {
    const app = await startWithRows();
    setTime('14:00:00');

    expect(await app.createIssue()).toEqual(prepareCreated(FIRST_NUMBER));
    expect(github.pathList).toHaveLength(1);
    expect(await app.fetchMergedItem(ITEM)).toMatchObject({
      item: { isSeen: true, issueNumber: FIRST_NUMBER },
    });
    expect(await app.fetchMergedItem(SECOND_ITEM)).toMatchObject({
      item: { isSeen: false, issueNumber: null },
    });
  });

  it('keeps its number when the row gets a question later', async () => {
    const app = await startWithRows();
    await app.createIssue();
    setTime('13:05:00');
    setPullList(preparePull({ number: 1, body: '- [ ] Q1', updatedAt: '2026-12-24T13:04:00Z' }));

    expect(await app.fetchMergedItem(ITEM)).toMatchObject({
      item: {
        isSeen: false,
        issueNumber: FIRST_NUMBER,
        questionList: [{ text: 'Q1', isTicked: false, issueNumber: null }],
      },
    });
  });
});

describe('a second request for the same row', () => {
  it('creates nothing, also after the row was brought back', async () => {
    const app = await startWithRows();
    await app.createIssue();
    await app.unmarkSeen({});
    github.requestList = [];

    expect(await app.createIssue()).toEqual({
      status: 409,
      answer: { ...NOT_CREATED, code: 'ISSUE_EXISTS', issueNumber: FIRST_NUMBER },
    });
    expect(github.requestList).toEqual([]);
    expect(await app.fetchMergedItem(ITEM)).toMatchObject({ item: { isSeen: false } });
  });

  it('creates nothing when it comes while the first one runs', async () => {
    const app = await startWithRows();
    const { isReached, release } = github.holdAnswers('/issues');
    const first = app.createIssue();
    await isReached;
    const second = app.createIssue({ item: 'Owner/Demo/1' });
    release();

    expect(await first).toEqual(prepareCreated(FIRST_NUMBER));
    expect(await second).toMatchObject({
      status: 409,
      answer: { code: 'ISSUE_EXISTS', issueNumber: FIRST_NUMBER },
    });
    expect(github.writeList).toHaveLength(1);
  });

  it('is one of two at the same time', async () => {
    const app = await startWithRows();
    const answerList = await Promise.all([app.createIssue(), app.createIssue()]);

    expect(github.writeList).toHaveLength(1);
    expect(new Set(answerList.map(({ status }) => status))).toEqual(new Set([OK, CONFLICT]));
    expect(answerList).toMatchObject([
      { answer: { issueNumber: FIRST_NUMBER } },
      { answer: { issueNumber: FIRST_NUMBER } },
    ]);
  });
});

/**
 * Holds the first look into the list. In the right order there is no second one before the first
 * change ends, so it is let go after a short time too.
 */
const holdFirstLookup = (): Promise<unknown> => {
  const signals = new EventEmitter();
  const isLookedUp = once(signals, 'first');
  const isSecondEnded = once(signals, 'second');
  const { findEntry } = RepositoryListRepository.prototype;
  vi.spyOn(RepositoryListRepository.prototype, 'findEntry')
    .mockImplementation(async function find(this: RepositoryListRepository, key) {
      const entry = await findEntry.call(this, key);
      signals.emit('second');

      return entry;
    })
    .mockImplementationOnce(async function findSlowly(this: RepositoryListRepository, key) {
      signals.emit('first');
      await Promise.race([isSecondEnded, wait(LOOKUP_MS)]);

      return findEntry.call(this, key);
    });

  return isLookedUp;
};

describe('the title and the text', () => {
  it.each([
    { name: 'an empty title', fields: { title: '' } },
    { name: 'a title of U+200B', fields: { title: '\u200B' } },
    { name: 'a title of 257 characters', fields: { title: 'a'.repeat(MAX_TITLE_LENGTH + 1) } },
    { name: 'an empty text', fields: { body: '' } },
    { name: 'a text of spaces and line breaks', fields: { body: ' \r\n \n' } },
    { name: 'a text of 65,537 characters', fields: { body: 'a'.repeat(MAX_TEXT_LENGTH + 1) } },
    { name: 'a marker', fields: { body: '<!-- afk:role=x -->' } },
    { name: 'a marker after an empty line', fields: { body: '\n  <!-- afk:' } },
    { name: 'no title', fields: { title: undefined } },
    { name: 'no text', fields: { body: undefined } },
    { name: 'no key', fields: { itemKey: undefined } },
  ])('are refused with 400 for $name, and it is no attempt', async ({ fields }) => {
    const app = await startWithRows();

    expect(await app.createIssue(fields)).toMatchObject({ status: 400 });
    expect(github.requestList).toEqual([]);
    expect(await readTables()).toEqual([[], [], []]);
  });

  it.each([
    { name: 'the longest title', title: 'я'.repeat(MAX_TITLE_LENGTH), body: TEXT },
    { name: 'the longest text', title: TITLE, body: 'я'.repeat(MAX_TEXT_LENGTH) },
    { name: 'a marker in the second sentence', title: TITLE, body: 'It is so. <!-- afk: is it.' },
  ])('are sent as they are with $name', async ({ title, body }) => {
    const app = await startWithRows();

    expect(await app.createIssue({ title, body })).toEqual(prepareCreated(FIRST_NUMBER));
    expect(github.writeList).toEqual([prepareIssueWrite(title, body)]);
  });
});

describe('a request that is not from Docket', () => {
  it.each([
    { name: 'the media type JSON', changes: { 'content-type': 'text/plain' } },
    { name: 'the header', changes: { 'x-docket-request': '' } },
    { name: 'the origin of Docket', changes: { origin: 'https://example.com' } },
  ])('gets 403 without $name and creates nothing', async ({ changes }) => {
    const app = await startWithRows();
    const headers = { ...app.getWritingHeaders(), ...changes };

    expect(await app.createIssue({ headers })).toMatchObject({ status: 403 });
    expect(github.requestList).toEqual([]);
    expect(await readTables()).toEqual([[], [], []]);
  });
});

describe('the record of the attempts', () => {
  it('has the kind, the item and the result of each one, and no title or text', async () => {
    const app = await startWithRows();
    await app.createIssue({ title: TITLE, body: TEXT });
    await app.createIssue({ title: TITLE, body: TEXT });
    github.intercept = ({ method }) => (method === 'POST' ? { status: 422, body: {} } : undefined);
    await app.createIssue({ item: SECOND_ITEM, title: TITLE, body: TEXT });

    expect(await fetchDecisionList()).toEqual([
      { kind: 'ISSUE', number: 1, head_sha: null, result: 'CREATED' },
      { kind: 'ISSUE', number: 1, head_sha: null, result: 'ISSUE_EXISTS' },
      { kind: 'ISSUE', number: 2, head_sha: null, result: 'GITHUB_FAILED' },
    ]);

    const stored = JSON.stringify(await readTables());

    expect([TITLE.trim(), 'Broken'].filter((text) => stored.includes(text))).toEqual([]);
  });
});

// The last one of the file: when it fails, the application cannot be closed.
describe('a second request while the list of repositories is slow for the first one', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('does not overtake it: both end, and there is one issue', async () => {
    const app = await startWithRows();
    const isLookedUp = holdFirstLookup();
    const first = app.createIssue();
    await isLookedUp;
    const answerList = await Promise.all([first, app.createIssue()]);

    expect(github.writeList).toHaveLength(1);
    expect(answerList).toMatchObject([
      { status: OK, answer: { issueNumber: FIRST_NUMBER } },
      { status: CONFLICT, answer: { code: 'ISSUE_EXISTS', issueNumber: FIRST_NUMBER } },
    ]);

    await app.close();
  });
});
