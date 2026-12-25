import { describe, expect, it } from 'vitest';

import type { MergedPullRequest, PullRequestComment } from './queue-input.types';

import { prepareQueueDayList } from './queue-days';

const HEAD_SHA = '98b3f4cbbbeb24f8336597e57186ec8e37f265f7';
const OLD_SHA = '9af65c453c1fc78398359d525e5137d1abd23091';
const REPOSITORY = { owner: 'owner', name: 'demo' };
const NOW = new Date('2026-12-24T13:00:00Z');
const READ_AT = '2026-12-24T13:00:00Z';
const USER_CAN_NOTICE_FILE_LIST = [
  { path: 'docs/specs/auth/spec.md', status: 'modified', lineCount: 1 },
  { path: 'src/index.ts', status: 'modified', lineCount: 1 },
];
const QUESTION = { code: 'QUESTION_NOT_ANSWERED', questionCount: 1, firstQuestion: 'Right?' };
const DIFFERS = { code: 'DIFFERS_FROM_STORY', itemIdList: ['A2'] };
const NOT_READABLE = { code: 'REVIEW_NOT_READABLE' };
const PAST_REVIEW = { code: 'MERGED_PAST_REVIEW' };
const NOTICE = { code: 'USER_CAN_NOTICE', capabilityList: ['auth'] };

interface ReviewOptions extends Partial<PullRequestComment> {
  sha?: string;
  verdict?: string;
  statusList?: string[];
  data?: string;
}

const prepareReview = ({
  sha = HEAD_SHA,
  verdict = 'pass',
  statusList,
  data,
  ...comment
}: ReviewOptions = {}): PullRequestComment => {
  const itemList = (statusList ?? []).map((status, index) => ({
    id: ['B1', 'A2'][index],
    status,
    evidenceList: [],
    testList: [],
    text: 'text',
  }));
  const json =
    data ??
    JSON.stringify({ version: 1, story: 4, requirementVersion: 'x', itemList, mustFixList: [] });
  const hasData = statusList !== undefined || data !== undefined;

  return {
    id: 1,
    authorLogin: 'owner',
    createdAt: '2026-12-23T10:00:00Z',
    body: [
      `<!-- afk:role=code-reviewer agent=code-reviewer-1 kind=review sha=${sha} verdict=${verdict} -->`,
      '## Code review',
      ...(hasData ? [`<!-- afk-data:${json} -->`] : []),
    ].join('\n'),
    ...comment,
  };
};

const preparePullRequest = (overrides: Partial<MergedPullRequest> = {}): MergedPullRequest => ({
  number: 1,
  title: 'feat: a change',
  url: 'https://github.com/owner/demo/pull/1',
  body: 'text',
  authorLogin: 'owner',
  mergedAt: '2026-12-23T12:00:00Z',
  headSha: HEAD_SHA,
  fileList: [],
  commentList: [prepareReview()],
  ...overrides,
});

const prepareDayList = (pullRequestList: MergedPullRequest[], timeZone = 'Europe/Kyiv') =>
  prepareQueueDayList({
    repositoryList: [
      {
        repository: REPOSITORY,
        readAt: READ_AT,
        failure: null,
        humanLoginList: ['Owner'],
        pullRequestList,
      },
    ],
    now: NOW,
    timeZone,
  });

const getReasonList = (overrides: Partial<MergedPullRequest>) => {
  const [day] = prepareDayList([preparePullRequest(overrides)]);

  return day?.rowList[0]?.reasonList ?? [];
};

const formatNumbers = (list: readonly { number: number }[] = []): string =>
  list.map(({ number }) => number).join(' ');

describe('reasons of the review', () => {
  it('has "differs from the story" with the ids of the deviated items', () => {
    const commentList = [prepareReview({ statusList: ['done', 'deviated'] })];

    expect(getReasonList({ commentList })).toEqual([DIFFERS]);
  });

  it('takes the newest review of the merged commit, whatever the order of the comments', () => {
    const newer = prepareReview({
      id: 2,
      createdAt: '2026-12-23T11:00:00Z',
      statusList: ['done', 'done'],
    });
    const older = prepareReview({ id: 3, statusList: ['done', 'deviated'] });

    expect(getReasonList({ commentList: [newer, older] })).toEqual([]);
  });

  it('takes the higher id of two reviews of the same second', () => {
    const commentList = [
      prepareReview({ id: 9, verdict: 'pass' }),
      prepareReview({ id: 8, verdict: 'changes' }),
    ];

    expect(getReasonList({ commentList })).toEqual([]);
  });

  it.each([
    ['there is no review', []],
    ['only an older commit was reviewed', [prepareReview({ sha: OLD_SHA })]],
    ['the verdict is changes', [prepareReview({ verdict: 'changes' })]],
    ['the only review is by another login', [prepareReview({ authorLogin: 'stranger' })]],
    ['the author of the review is gone', [prepareReview({ authorLogin: null })]],
  ])('has "merged past the review" when %s', (_name, commentList) => {
    expect(getReasonList({ commentList })).toEqual([PAST_REVIEW]);
  });

  it('ignores a review by another login after a real one', () => {
    const foreign = prepareReview({
      id: 2,
      createdAt: '2026-12-23T11:00:00Z',
      authorLogin: 'stranger',
      verdict: 'changes',
    });

    expect(getReasonList({ commentList: [prepareReview(), foreign] })).toEqual([]);
  });

  it.each([
    ['an unknown version', prepareReview({ data: '{"version":2}' })],
    ['data that is cut', prepareReview({ data: '{"version":1,"story"' })],
    ['an unknown verdict', prepareReview({ verdict: 'maybe' })],
    ['a story and no data', prepareReview({ verdict: 'pass story=4' })],
  ])('is a row with "the review cannot be read" for %s', (_name, review) => {
    expect(getReasonList({ commentList: [review] })).toEqual([NOT_READABLE]);
  });

  it('keeps "merged past the review" when the data of requested changes cannot be read', () => {
    const commentList = [prepareReview({ verdict: 'changes', data: '{}' })];

    expect(getReasonList({ commentList })).toEqual([NOT_READABLE, PAST_REVIEW]);
  });
});

describe('rows and quiet pull requests', () => {
  it('has one row with all reasons in their order', () => {
    const reasonList = getReasonList({
      body: '- [ ] Right?',
      fileList: USER_CAN_NOTICE_FILE_LIST,
      commentList: [prepareReview({ verdict: 'changes', statusList: ['done', 'deviated'] })],
    });

    expect(reasonList).toEqual([QUESTION, DIFFERS, PAST_REVIEW, NOTICE]);
  });

  it('returns what identifies a pull request, and no reasons for a quiet one', () => {
    const [day] = prepareDayList([
      preparePullRequest({ number: 2 }),
      preparePullRequest({ body: '- [ ] Right?' }),
    ]);
    const shared = {
      repository: REPOSITORY,
      title: 'feat: a change',
      url: 'https://github.com/owner/demo/pull/1',
      mergedAt: '2026-12-23T12:00:00Z',
    };

    expect(day).toEqual({
      date: '2026-12-23',
      mergedCount: 2,
      rowList: [{ ...shared, number: 1, reasonList: [QUESTION] }],
      quietList: [{ ...shared, number: 2 }],
    });
  });

  it('sorts the rows by their first reason, then by number', () => {
    const [day] = prepareDayList([
      preparePullRequest({ number: 5, fileList: USER_CAN_NOTICE_FILE_LIST }),
      preparePullRequest({ number: 6, commentList: [] }),
      preparePullRequest({ number: 9, body: '- [ ] Right?' }),
      preparePullRequest({ number: 7, body: '- [ ] Right?' }),
      preparePullRequest({
        number: 8,
        commentList: [prepareReview({ statusList: ['done', 'deviated'] })],
      }),
    ]);

    expect(formatNumbers(day?.rowList)).toBe('7 9 8 6 5');
  });

  it('gives a review that cannot be read the place of "differs from the story"', () => {
    const [day] = prepareDayList([
      preparePullRequest({ number: 1, commentList: [] }),
      preparePullRequest({
        number: 4,
        commentList: [prepareReview({ statusList: ['done', 'deviated'] })],
      }),
      preparePullRequest({ number: 3, commentList: [prepareReview({ verdict: 'maybe' })] }),
    ]);

    expect(formatNumbers(day?.rowList)).toBe('3 4 1');
  });

  it('sorts the quiet pull requests by number', () => {
    const [day] = prepareDayList([
      preparePullRequest({ number: 12 }),
      preparePullRequest({ number: 3 }),
    ]);

    expect(formatNumbers(day?.quietList)).toBe('3 12');
  });

  it.each(['dependabot[bot]', 'renovate[bot]'])('keeps %s always quiet', (authorLogin) => {
    const [day] = prepareDayList([
      preparePullRequest({ authorLogin, body: '- [ ] Right?', commentList: [] }),
    ]);

    expect(day).toMatchObject({ rowList: [], quietList: [{ number: 1 }] });
  });
});

describe('days', () => {
  it('has the newest day first and no day without a merge', () => {
    const dayList = prepareDayList([
      preparePullRequest({ mergedAt: '2026-12-20T12:00:00Z' }),
      preparePullRequest({ mergedAt: '2026-12-24T12:00:00Z' }),
      preparePullRequest({ mergedAt: '2026-12-22T12:00:00Z' }),
    ]);

    expect(dayList.map(({ date }) => date)).toEqual(['2026-12-24', '2026-12-22', '2026-12-20']);
  });

  it('starts at midnight of the seventh day in the time zone', () => {
    const [day, ...restList] = prepareDayList([
      preparePullRequest({ number: 1, mergedAt: '2026-12-17T22:00:30Z' }),
      preparePullRequest({ number: 2, mergedAt: '2026-12-17T21:59:30Z' }),
    ]);

    expect(restList).toEqual([]);
    expect(day).toMatchObject({ date: '2026-12-18', quietList: [{ number: 1 }] });
  });

  it('keeps seven calendar days when the clock changes inside them', () => {
    const dayList = prepareQueueDayList({
      repositoryList: [
        {
          repository: REPOSITORY,
          readAt: READ_AT,
          failure: null,
          humanLoginList: ['owner'],
          pullRequestList: [
            preparePullRequest({ number: 1, mergedAt: '2026-10-21T21:00:30Z' }),
            preparePullRequest({ number: 2, mergedAt: '2026-10-21T20:59:30Z' }),
          ],
        },
      ],
      now: new Date('2026-10-28T12:00:00Z'),
      timeZone: 'Europe/Kyiv',
    });

    expect(dayList).toMatchObject([{ date: '2026-10-22', quietList: [{ number: 1 }] }]);
  });

  it('puts the pull requests of two repositories into one day', () => {
    const dayList = prepareQueueDayList({
      repositoryList: ['one', 'two'].map((name) => ({
        repository: { owner: 'owner', name },
        readAt: READ_AT,
        failure: null,
        humanLoginList: ['owner'],
        pullRequestList: [preparePullRequest()],
      })),
      now: NOW,
      timeZone: 'UTC',
    });

    expect(dayList).toMatchObject([
      {
        mergedCount: 2,
        quietList: [{ repository: { name: 'one' } }, { repository: { name: 'two' } }],
      },
    ]);
  });
});
