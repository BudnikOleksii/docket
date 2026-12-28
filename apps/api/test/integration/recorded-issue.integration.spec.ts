import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { LiveApp } from '../helpers/live-app';

import { useLiveApp } from '../helpers/live-app';

const CLOSED_PORT_URL = 'postgres://test:test@127.0.0.1:1/test';
const TIME_ZONE = 'Europe/Kyiv';
const WITH_QUESTIONS = 'owner/supertool/196';
const WITHOUT_QUESTIONS = 'owner/supertool/131';
const FIRST_NUMBER = 232;
const QUESTION_COUNT = 10;
const REFUSED = { issueState: 'NOT_CREATED', issueNumber: null, gitHubFailureCode: null };

const { startRecorded, queryRows } = useLiveApp();

beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => {
      throw new Error('Recorded data must not use the network');
    }),
  );
});

afterEach(() => {
  expect(fetch).not.toHaveBeenCalled();
  vi.unstubAllGlobals();
});

const prepareCreated = (issueNumber: number) => ({ status: 200, answer: { issueNumber } });

const prepareExisting = (issueNumber: number) => ({
  status: 409,
  answer: { ...REFUSED, code: 'ISSUE_EXISTS', issueNumber },
});

const fetchKeyList = async (app: LiveApp): Promise<string[]> => {
  const { item } = await app.fetchMergedItem(WITH_QUESTIONS);

  return item.questionList.map(({ key }) => key);
};

const fetchDay = async (app: LiveApp, date: string) => {
  const { dayList } = await app.fetchQueue(TIME_ZONE);
  const day = dayList.find((entry) => entry.date === date);

  return {
    rowNumbers: day?.rowList.map(({ number }) => number).join(' '),
    seenNumbers: day?.quietList
      .filter(({ isSeen }) => isSeen)
      .map(({ number }) => number)
      .join(' '),
    reasonList: day?.rowList.find(({ number }) => WITH_QUESTIONS.endsWith(`/${number}`))
      ?.reasonList,
  };
};

const readTables = async () => [
  await queryRows('select * from seen_mark'),
  await queryRows('select * from created_issue'),
];

describe('an issue on recorded data', () => {
  it('gets the next number after the recorded ones, from a question and from a row', async () => {
    const app = await startRecorded();
    const [firstKey, ...otherKeyList] = await fetchKeyList(app);

    expect(await app.createIssue({ item: WITH_QUESTIONS, itemKey: firstKey })).toEqual(
      prepareCreated(FIRST_NUMBER),
    );
    expect(await app.createIssue({ item: WITHOUT_QUESTIONS })).toEqual(
      prepareCreated(FIRST_NUMBER + 1),
    );

    const { item } = await app.fetchMergedItem(WITH_QUESTIONS);

    expect(item).toMatchObject({ issueNumber: null, isSeen: false });
    expect(
      item.questionList.map(({ isTicked, issueNumber }) => ({ isTicked, issueNumber })),
    ).toEqual([
      { isTicked: true, issueNumber: FIRST_NUMBER },
      ...otherKeyList.map(() => ({ isTicked: false, issueNumber: null })),
    ]);
    expect(await fetchDay(app, '2026-12-23')).toMatchObject({
      reasonList: [{ questionCount: 10, tickedCount: 1 }, {}],
    });
    expect(await fetchDay(app, '2026-12-22')).toMatchObject({ rowNumbers: '', seenNumbers: '131' });
  });

  it('makes a row quiet when it is from the last question without a tick', async () => {
    const app = await startRecorded();
    const [lastKey, ...otherKeyList] = await fetchKeyList(app);
    await Promise.all(
      otherKeyList.map(async (itemKey) => app.markSeen({ item: WITH_QUESTIONS, itemKey })),
    );
    await app.createIssue({ item: WITH_QUESTIONS, itemKey: lastKey });

    expect(otherKeyList).toHaveLength(QUESTION_COUNT - 1);
    expect(await fetchDay(app, '2026-12-23')).toMatchObject({
      rowNumbers: '190 195 201 203 204',
      seenNumbers: '196',
    });
  });

  it('leaves the number at a question whose tick is taken back, and there is no second one', async () => {
    const app = await startRecorded();
    const [itemKey = ''] = await fetchKeyList(app);
    const question = { item: WITH_QUESTIONS, itemKey };
    await app.createIssue(question);
    await app.unmarkSeen(question);

    expect(await app.createIssue(question)).toEqual(prepareExisting(FIRST_NUMBER));

    const { item } = await app.fetchMergedItem(WITH_QUESTIONS);

    expect(item.questionList[0]).toMatchObject({ isTicked: false, issueNumber: FIRST_NUMBER });
  });

  it('leaves the number at a row that is brought back, and there is no second one', async () => {
    const app = await startRecorded();
    await app.createIssue({ item: WITHOUT_QUESTIONS });

    expect(await app.fetchMergedItem(WITHOUT_QUESTIONS)).toMatchObject({
      item: { isSeen: true, issueNumber: FIRST_NUMBER },
    });

    await app.unmarkSeen({ item: WITHOUT_QUESTIONS });

    expect(await app.createIssue({ item: 'Owner/SuperTool/131' })).toEqual(
      prepareExisting(FIRST_NUMBER),
    );
    expect(await app.fetchMergedItem(WITHOUT_QUESTIONS)).toMatchObject({
      item: { isSeen: false, issueNumber: FIRST_NUMBER },
    });
    expect(await fetchDay(app, '2026-12-22')).toMatchObject({ rowNumbers: '131' });
  });

  it('is still there after a restart, with its mark', async () => {
    const app = await startRecorded();
    await app.createIssue({ item: WITHOUT_QUESTIONS });
    await app.close();

    const nextApp = await startRecorded();

    expect(await nextApp.fetchMergedItem(WITHOUT_QUESTIONS)).toMatchObject({
      item: { isSeen: true, issueNumber: FIRST_NUMBER },
    });
  });
});

describe('what cannot become an issue', () => {
  it.each([
    { item: 'owner/supertool/999', status: 404, code: 'ITEM_NOT_KNOWN' },
    { item: 'owner/supertool/abc', status: 404, code: 'ITEM_NOT_KNOWN' },
    { item: 'owner/supertool/230', status: 404, code: 'ITEM_NOT_KNOWN' },
    { item: 'owner/other/131', status: 404, code: 'ITEM_NOT_KNOWN' },
    { item: 'owner/supertool/229', status: 409, code: 'NOT_MERGED' },
    { item: 'owner/supertool/219', status: 409, code: 'NOT_A_ROW' },
    { item: WITH_QUESTIONS, status: 409, code: 'HAS_QUESTIONS' },
    { item: WITH_QUESTIONS, itemKey: 'unknown', status: 404, code: 'KEY_NOT_KNOWN' },
  ])('$item is $code, and nothing is stored', async ({ status, code, ...options }) => {
    const app = await startRecorded();

    expect(await app.createIssue(options)).toEqual({ status, answer: { ...REFUSED, code } });
    expect(await readTables()).toEqual([[], []]);
  });
});

describe('a database that does not answer', () => {
  it('makes the creation an error', async () => {
    const app = await startRecorded(CLOSED_PORT_URL);

    expect(await app.createIssue({ item: WITHOUT_QUESTIONS })).toMatchObject({ status: 500 });
  });
});
