import { describe, expect, it } from 'vitest';

import { getStoryReview } from './story-review';

const HEAD_SHA = '98b3f4cbbbeb24f8336597e57186ec8e37f265f7';
const COMMENT_ID = 7;
const COMMENT_URL = 'https://github.com/owner/demo/pull/5#issuecomment-7';
const ITEM_LIST = [
  { id: 'B1', status: 'done', evidenceList: ['src/a.ts:1'], testList: ['CI'], text: 'It works' },
  { id: 'A1', status: 'deviated', evidenceList: [], testList: [], text: 'It is', note: 'why' },
];
const DATA = {
  version: 1,
  story: 4,
  requirementVersion: 'abc',
  itemList: ITEM_LIST,
  mustFixList: [],
};
const STORY_REVIEW = `sha=${HEAD_SHA} verdict=pass story=4`;

const prepareComment = (fields: string, data?: unknown) => ({
  id: COMMENT_ID,
  authorLogin: 'owner',
  createdAt: '2026-12-24T10:00:00Z',
  body: [
    `<!-- afk:role=code-reviewer agent=code-reviewer-1 kind=review ${fields} -->`,
    '## Code review',
    ...(data === undefined ? [] : [`<!-- afk-data:${JSON.stringify(data)} -->`]),
  ].join('\n'),
});

const getReview = (...commentList: ReturnType<typeof prepareComment>[]) =>
  getStoryReview({ url: 'https://github.com/owner/demo/pull/5', headSha: HEAD_SHA, commentList }, [
    'owner',
  ]);

describe('getStoryReview', () => {
  it('has the items of a readable review in its order, and the address of the comment', () => {
    expect(getReview(prepareComment(STORY_REVIEW, DATA))).toEqual({
      state: 'LISTED',
      url: COMMENT_URL,
      itemList: ITEM_LIST,
    });
  });

  it.each([
    ['there is none', []],
    ['it is of an older commit', [prepareComment('sha=old verdict=pass story=4', DATA)]],
    ['a stranger wrote it', [{ ...prepareComment(STORY_REVIEW, DATA), authorLogin: 'stranger' }]],
  ])('has no review when %s', (_name, commentList) => {
    expect(getReview(...commentList)).toEqual({ state: 'NO_REVIEW', url: null, itemList: [] });
  });

  it.each([
    ['no story', 'NO_STORY', prepareComment(`sha=${HEAD_SHA} verdict=changes`)],
    ['good data and no story', 'NO_STORY', prepareComment(`sha=${HEAD_SHA} verdict=pass`, DATA)],
    ['broken data', 'NOT_READABLE', prepareComment(STORY_REVIEW, { version: 2 })],
    ['no data', 'NOT_READABLE', prepareComment(STORY_REVIEW)],
    [
      'good data and an unknown verdict',
      'NOT_READABLE',
      prepareComment(`sha=${HEAD_SHA} verdict=maybe story=4`, DATA),
    ],
    [
      'an unknown verdict and no story',
      'NOT_READABLE',
      prepareComment(`sha=${HEAD_SHA} verdict=maybe`),
    ],
  ])('has the address and no items for a review with %s', (_name, state, comment) => {
    expect(getReview(comment)).toEqual({ state, url: COMMENT_URL, itemList: [] });
  });

  it('takes the latest review of the head', () => {
    const later = {
      ...prepareComment(`sha=${HEAD_SHA} verdict=pass`),
      id: 8,
      createdAt: '2026-12-24T11:00:00Z',
    };

    expect(getReview(prepareComment(STORY_REVIEW, DATA), later)).toEqual({
      state: 'NO_STORY',
      url: 'https://github.com/owner/demo/pull/5#issuecomment-8',
      itemList: [],
    });
  });
});
