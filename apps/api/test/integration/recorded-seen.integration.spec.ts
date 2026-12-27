import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { LiveApp } from '../helpers/live-app';

import { useLiveApp } from '../helpers/live-app';

const CLOSED_PORT_URL = 'postgres://test:test@127.0.0.1:1/test';
const TIME_ZONE = 'Europe/Kyiv';
const WITH_QUESTIONS = 'owner/supertool/196';
const WITHOUT_QUESTIONS = 'owner/supertool/131';
const DONE = { status: 204, answer: undefined };
const MARK_QUERY = 'select owner, name, number, item_key from seen_mark order by number, item_key';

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

const fetchKeyList = async (app: LiveApp): Promise<string[]> => {
  const { item } = await app.fetchMergedItem(WITH_QUESTIONS);

  return item.questionList.map(({ key }) => key);
};

const markAll = async (app: LiveApp, itemKeyList: readonly string[]): Promise<void> => {
  const answerList = await Promise.all(
    itemKeyList.map(async (itemKey) => app.markSeen({ item: WITH_QUESTIONS, itemKey })),
  );

  expect(answerList).toEqual(itemKeyList.map(() => DONE));
};

const fetchDay = async (app: LiveApp, date: string) => {
  const { dayList } = await app.fetchQueue(TIME_ZONE);
  const day = dayList.find((entry) => entry.date === date);

  return {
    mergedCount: day?.mergedCount,
    rowNumbers: day?.rowList.map(({ number }) => number).join(' '),
    quietList: day?.quietList.map(({ number, isSeen }) => ({ number, isSeen })),
  };
};

/** Its counts in the queue, or nothing when it is not a row. */
const fetchCounts = async (app: LiveApp): Promise<string | undefined> => {
  const { dayList } = await app.fetchQueue(TIME_ZONE);
  const row = dayList
    .find(({ date }) => date === '2026-12-23')
    ?.rowList.find(({ url }) => url.endsWith('/196'));
  const reason = row?.reasonList[0];

  return reason !== undefined && 'tickedCount' in reason
    ? `${reason.tickedCount} of ${reason.questionCount}: ${reason.firstQuestion}`
    : undefined;
};

const QUESTION_COUNT = 10;
const BOTH = 2;
const ALL_BUT_ONE = 9;
const FIRST_QUESTION = 'The form of a category offers only main categories as parents.';
const formatCounts = (tickedCount: number): string => `${tickedCount} of 10: ${FIRST_QUESTION}`;

describe('the questions of #196', () => {
  it('are ticked one by one, and a tick is taken back', async () => {
    const app = await startRecorded();
    const [firstKey = '', secondKey = ''] = await fetchKeyList(app);

    expect(await fetchCounts(app)).toBe(formatCounts(0));

    await markAll(app, [firstKey]);

    expect(await fetchCounts(app)).toBe(formatCounts(1));

    await markAll(app, [secondKey]);

    expect(await fetchCounts(app)).toBe(formatCounts(BOTH));
    expect(await app.unmarkSeen({ item: WITH_QUESTIONS, itemKey: firstKey })).toEqual(DONE);
    expect(await app.unmarkSeen({ item: WITH_QUESTIONS, itemKey: secondKey })).toEqual(DONE);
    expect(await fetchCounts(app)).toBe(formatCounts(0));
  });

  it('have keys of their own on the page, which says which ones are ticked', async () => {
    const app = await startRecorded();
    const keyList = await fetchKeyList(app);
    await markAll(app, keyList.slice(0, 1));
    const { item } = await app.fetchMergedItem(WITH_QUESTIONS);

    expect(new Set(keyList).size).toBe(QUESTION_COUNT);
    expect(item.questionList.map(({ isTicked }) => isTicked)).toEqual(
      keyList.map((_key, index) => index === 0),
    );
    expect(item).toMatchObject({ isSeen: false, reasonList: [{ tickedCount: 1 }, {}] });
  });

  it('make it quiet when all of them are ticked, and one tick less brings it back', async () => {
    const app = await startRecorded();
    const keyList = await fetchKeyList(app);
    await markAll(app, keyList.slice(1));

    expect(await fetchCounts(app)).toBe(formatCounts(ALL_BUT_ONE));

    await markAll(app, keyList.slice(0, 1));

    expect(await fetchDay(app, '2026-12-23')).toEqual({
      mergedCount: 7,
      rowNumbers: '190 195 201 203 204',
      quietList: [
        { number: 196, isSeen: true },
        { number: 219, isSeen: false },
      ],
    });
    expect(await app.fetchMergedItem(WITH_QUESTIONS)).toMatchObject({
      item: { isSeen: true, reasonList: [{ questionCount: 10, tickedCount: 10 }, {}] },
    });

    const [itemKey = ''] = keyList;
    await app.unmarkSeen({ item: WITH_QUESTIONS, itemKey });

    expect(await fetchCounts(app)).toBe(formatCounts(ALL_BUT_ONE));
  });

  it('lose every tick when the row is brought back', async () => {
    const app = await startRecorded();
    await markAll(app, await fetchKeyList(app));

    expect(await fetchCounts(app)).toBeUndefined();
    expect(await app.unmarkSeen({ item: WITH_QUESTIONS })).toEqual(DONE);
    expect(await fetchCounts(app)).toBe(formatCounts(0));
    expect(await queryRows(MARK_QUERY)).toEqual([]);
  });
});

describe('#131, which has no question', () => {
  it('is marked as a whole and brought back', async () => {
    const app = await startRecorded();

    expect(await app.markSeen({ item: WITHOUT_QUESTIONS })).toEqual(DONE);
    expect(await fetchDay(app, '2026-12-22')).toEqual({
      mergedCount: 2,
      rowNumbers: '',
      quietList: [
        { number: 131, isSeen: true },
        { number: 165, isSeen: false },
      ],
    });
    expect(await app.fetchMergedItem(WITHOUT_QUESTIONS)).toMatchObject({
      item: { isSeen: true, reasonList: [{ code: 'MERGED_PAST_REVIEW' }] },
    });
    expect(await app.fetchMergedItem('owner/supertool/219')).toMatchObject({
      item: { isSeen: false },
    });

    expect(await app.unmarkSeen({ item: WITHOUT_QUESTIONS })).toEqual(DONE);
    expect(await fetchDay(app, '2026-12-22')).toMatchObject({ rowNumbers: '131' });
  });

  it('is the same item in another case of the address', async () => {
    const app = await startRecorded();

    expect(await app.markSeen({ item: 'Owner/SuperTool/131' })).toEqual(DONE);
    expect(await fetchDay(app, '2026-12-22')).toMatchObject({ rowNumbers: '' });
    expect(await queryRows(MARK_QUERY)).toEqual([
      { owner: 'owner', name: 'supertool', number: 131, item_key: 'row' },
    ]);
  });
});

describe('the same request twice', () => {
  it('is a success and makes one mark, with the time of the first one', async () => {
    const app = await startRecorded();
    const [itemKey = ''] = await fetchKeyList(app);
    await markAll(app, [itemKey]);
    const markList = await queryRows('select * from seen_mark');
    await markAll(app, [itemKey]);
    await markAll(app, [itemKey, itemKey]);

    expect(markList).toHaveLength(1);
    expect(await queryRows('select * from seen_mark')).toEqual(markList);
  });

  it('is a success when the tick is taken back', async () => {
    const app = await startRecorded();
    const [itemKey = ''] = await fetchKeyList(app);
    const tick = { item: WITH_QUESTIONS, itemKey };
    await markAll(app, [itemKey]);

    expect(await app.unmarkSeen(tick)).toEqual(DONE);
    expect(await app.unmarkSeen(tick)).toEqual(DONE);
    expect(await queryRows(MARK_QUERY)).toEqual([]);
  });

  it('at the same time makes one mark', async () => {
    const app = await startRecorded();
    const [itemKey = ''] = await fetchKeyList(app);
    await markAll(app, [itemKey, itemKey]);

    expect(await queryRows('select * from seen_mark')).toHaveLength(1);
  });
});

describe('a refused mark', () => {
  it.each([
    { item: 'owner/supertool/999', status: 404, code: 'ITEM_NOT_KNOWN' },
    { item: 'owner/supertool/abc', status: 404, code: 'ITEM_NOT_KNOWN' },
    { item: 'owner/supertool/230', status: 404, code: 'ITEM_NOT_KNOWN' },
    { item: 'owner/other/131', status: 404, code: 'ITEM_NOT_KNOWN' },
    { item: 'owner/supertool/229', status: 409, code: 'NOT_MERGED' },
    { item: 'owner/supertool/219', status: 409, code: 'NOT_A_ROW' },
    { item: WITH_QUESTIONS, status: 409, code: 'HAS_QUESTIONS' },
    { item: WITH_QUESTIONS, itemKey: 'unknown', status: 404, code: 'KEY_NOT_KNOWN' },
  ])('of $item is $code and stores nothing', async ({ status, code, ...options }) => {
    const app = await startRecorded();

    expect(await app.markSeen(options)).toEqual({ status, answer: { code } });
    expect(await queryRows(MARK_QUERY)).toEqual([]);
  });

  it.each([
    { item: 'owner/supertool/999', status: 404, code: 'ITEM_NOT_KNOWN' },
    { item: 'owner/supertool/229', status: 409, code: 'NOT_MERGED' },
    { item: 'owner/supertool/219', status: 409, code: 'NOT_A_ROW' },
    { item: WITH_QUESTIONS, itemKey: 'unknown', status: 404, code: 'KEY_NOT_KNOWN' },
  ])('of $item cannot be taken back either: $code', async ({ status, code, ...options }) => {
    const app = await startRecorded();
    const keyList = await fetchKeyList(app);
    await markAll(app, keyList.slice(0, 1));

    expect(await app.unmarkSeen(options)).toEqual({ status, answer: { code } });
    expect(await fetchCounts(app)).toBe(formatCounts(1));
  });
});

describe('the database', () => {
  it('keeps the marks for a new start of the API', async () => {
    const app = await startRecorded();
    const keyList = await fetchKeyList(app);
    await markAll(app, keyList.slice(0, 1));
    await app.markSeen({ item: WITHOUT_QUESTIONS });
    await app.close();
    const nextApp = await startRecorded();

    expect(await fetchCounts(nextApp)).toBe(formatCounts(1));
    expect(await fetchDay(nextApp, '2026-12-22')).toMatchObject({ rowNumbers: '' });
  });

  it('that does not answer makes a mark an error', async () => {
    const app = await startRecorded(CLOSED_PORT_URL);

    expect(await app.markSeen({ item: WITHOUT_QUESTIONS })).toMatchObject({ status: 500 });
  });
});

describe('a request without a body', () => {
  it('passes with the media type JSON', async () => {
    const app = await startRecorded();

    expect(
      await app.fetchPath({
        path: `/api/items/${WITHOUT_QUESTIONS}/seen/row`,
        method: 'PUT',
        headers: app.getWritingHeaders(),
      }),
    ).toMatchObject({ status: 204, body: '' });
  });
});
