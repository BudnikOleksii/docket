import { describe, expect, it } from 'vitest';

import type { LiveApp } from '../helpers/live-app';
import type { LocalPull } from '../helpers/local-github';

import { preparePull, setTime, useLiveQueue } from '../helpers/live-queue';

const ITEM = 'owner/demo/1';
const SECOND_ITEM = 'owner/demo/2';
const SECOND_NUMBER = 2;
const DONE = { status: 204, answer: undefined };
const FAILED = 503;
const MARK_QUERY = 'select number, item_key from seen_mark order by number, item_key';

const { github, start, setPullList, queryRows } = useLiveQueue();

const fetchKeyByText = async (app: LiveApp, item = ITEM): Promise<Map<string, string>> => {
  const {
    item: { questionList },
  } = await app.fetchMergedItem(item);

  return new Map(questionList.map(({ text, key }) => [text, key]));
};

const tick = async (app: LiveApp, ...textList: string[]): Promise<void> => {
  const keyByText = await fetchKeyByText(app);
  const answerList = await Promise.all(
    textList.map(async (text) => app.markSeen({ itemKey: keyByText.get(text) ?? text })),
  );

  expect(answerList).toEqual(textList.map(() => DONE));
};

/** `row 2 of 3`, `row` without questions, `seen` or `quiet`. */
const fetchState = async (app: LiveApp, number = 1): Promise<string | undefined> => {
  const { dayList } = await app.fetchQueue();
  const quiet = dayList.flatMap((day) => day.quietList).find((entry) => entry.number === number);
  const row = dayList.flatMap((day) => day.rowList).find((entry) => entry.number === number);

  if (quiet !== undefined) {
    return quiet.isSeen ? 'seen' : 'quiet';
  }

  const reason = row?.reasonList[0];

  return reason !== undefined && 'tickedCount' in reason
    ? `row ${reason.tickedCount} of ${reason.questionCount}`
    : row && 'row';
};

/** GitHub has the new body five minutes later, so the next request reads it. */
const changeBody = (body: string, pull: Partial<LocalPull> = {}): void => {
  setTime('13:05:00');
  setPullList(preparePull({ number: 1, body, updatedAt: '2026-12-24T13:04:00Z', ...pull }));
};

describe('a changed body', () => {
  it('keeps the ticks of the unchanged questions, and a new question brings the row back', async () => {
    setPullList(preparePull({ number: 1, body: '- [ ] Q1\n- [ ] Q2' }));
    const app = await start();
    await tick(app, 'Q1', 'Q2');

    expect(await fetchState(app)).toBe('seen');

    changeBody('- [ ] Q2\n- [ ] Q3\n\n## Other\n- [ ] Q1');

    expect(await fetchState(app)).toBe('row 2 of 3');

    await tick(app, 'Q3');

    expect(await fetchState(app)).toBe('seen');
  });

  it('takes the tick of a question whose text changes', async () => {
    setPullList(preparePull({ number: 1, body: '- [ ] Q1' }));
    const app = await start();
    await tick(app, 'Q1');
    changeBody('- [ ] Q1, really?');

    expect(await fetchState(app)).toBe('row 0 of 1');
  });

  it('brings back a row that was marked as a whole when it gets a question', async () => {
    setPullList(preparePull({ number: 1, commentList: [] }));
    const app = await start();

    expect(await fetchState(app)).toBe('row');
    expect(await app.markSeen({})).toEqual(DONE);
    expect(await fetchState(app)).toBe('seen');

    changeBody('- [ ] Q1', { commentList: [] });

    expect(await fetchState(app)).toBe('row 0 of 1');
  });

  it('makes a row seen when the last question without a tick is deleted', async () => {
    setPullList(preparePull({ number: 1, body: '- [ ] Q1\n- [ ] Q2' }));
    const app = await start();
    await tick(app, 'Q1');

    expect(await fetchState(app)).toBe('row 1 of 2');

    changeBody('- [ ] Q1');

    expect(await fetchState(app)).toBe('seen');
  });
});

describe('two questions with the same text', () => {
  it('have ticks of their own', async () => {
    setPullList(preparePull({ number: 1, body: '- [ ] Works?\n- [ ] Works?' }));
    const app = await start();
    const { item } = await app.fetchMergedItem(ITEM);
    const [firstKey = '', secondKey = ''] = item.questionList.map(({ key }) => key);

    expect(await app.markSeen({ itemKey: secondKey })).toEqual(DONE);
    expect(await app.fetchMergedItem(ITEM)).toMatchObject({
      item: { isSeen: false, questionList: [{ isTicked: false }, { isTicked: true }] },
    });

    expect(await app.markSeen({ itemKey: firstKey })).toEqual(DONE);
    expect(await app.fetchMergedItem(ITEM)).toMatchObject({ item: { isSeen: true } });
  });
});

describe('what is stored about GitHub', () => {
  it('can be deleted and read again without losing a mark', async () => {
    setPullList(
      preparePull({ number: 1, body: '- [ ] Q1\n- [ ] Q2' }),
      preparePull({ number: 2, commentList: [] }),
    );
    const app = await start();
    await tick(app, 'Q1');
    await app.markSeen({ item: SECOND_ITEM });
    await queryRows('update repository set answers = null, read_at = null');
    await queryRows('delete from item_snapshot');
    github.requestList = [];

    expect(await fetchState(app)).toBe('row 1 of 2');
    expect(await fetchState(app, SECOND_NUMBER)).toBe('seen');
    expect(github.requestList).not.toEqual([]);
  });

  it('is enough for a mark when it is old and GitHub does not answer', async () => {
    setPullList(preparePull({ number: 1, commentList: [] }));
    const app = await start();
    await app.fetchQueue();
    github.requestList = [];
    github.intercept = () => ({ status: FAILED });
    setTime('14:00:00');

    expect(await app.unmarkSeen({})).toEqual(DONE);
    expect(await app.markSeen({})).toEqual(DONE);
    expect(github.requestList).toEqual([]);
    expect(await fetchState(app)).toBe('seen');
  });
});

describe('a merge that is no row', () => {
  it('cannot be marked when it is too old', async () => {
    setPullList(
      preparePull({ number: 1, commentList: [], mergedAt: '2026-12-15T12:00:00Z' }),
      preparePull({ number: 2 }),
    );
    const app = await start();
    await app.fetchQueue();

    expect(await app.markSeen({})).toEqual({ status: 404, answer: { code: 'ITEM_NOT_KNOWN' } });
  });

  it('cannot be marked when a dependency bot made it', async () => {
    setPullList(
      preparePull({
        number: 1,
        authorLogin: 'renovate[bot]',
        body: '- [ ] Q1',
        commentList: [],
      }),
    );
    const app = await start();
    await app.fetchQueue();

    expect(await app.markSeen({})).toEqual({ status: 409, answer: { code: 'NOT_A_ROW' } });
    expect(await queryRows(MARK_QUERY)).toEqual([]);
  });
});

describe('a request that is not from Docket', () => {
  it.each([
    { name: 'the media type JSON', changes: { 'content-type': 'text/plain' } },
    { name: 'the header', changes: { 'x-docket-request': '' } },
    { name: 'the origin of Docket', changes: { origin: 'https://example.com' } },
  ])('gets 403 without $name and changes nothing', async ({ changes }) => {
    setPullList(
      preparePull({ number: 1, commentList: [] }),
      preparePull({ number: 2, commentList: [] }),
    );
    const app = await start();
    await app.fetchQueue();
    const headers = { ...app.getWritingHeaders(), ...changes };

    expect(await app.markSeen({ headers })).toMatchObject({ status: 403 });
    expect(await queryRows(MARK_QUERY)).toEqual([]);

    await app.markSeen({ item: SECOND_ITEM });

    expect(await app.unmarkSeen({ item: SECOND_ITEM, headers })).toMatchObject({ status: 403 });
    expect(await queryRows(MARK_QUERY)).toEqual([{ number: 2, item_key: 'row' }]);
  });
});
