import { describe, expect, it } from 'vitest';

import { WHOLE_ROW_KEY } from '@docket/config/src/decision/whole-row-key';

import { getMergeFindings } from './merge-reasons';
import { prepareKeyedQuestionList } from './question-keys';

const HUMAN_LOGIN_LIST = ['owner'];
const NO_KEYS = new Set<string>();
const [FIRST = '', SECOND = ''] = prepareKeyedQuestionList([
  { text: 'First?' },
  { text: 'Second?' },
]).map(({ key }) => key);

const PASSED_REVIEW = {
  id: 1,
  authorLogin: 'owner',
  createdAt: '2026-12-23T10:00:00Z',
  body: '<!-- afk:role=code-reviewer agent=code-reviewer-1 kind=review sha=abc verdict=pass -->',
};

const preparePullRequest = (authorLogin: string) => ({
  number: 1,
  title: 'title',
  url: 'https://github.com/owner/demo/pull/1',
  body: '- [ ] First?\n## Open\n- [ ] Second?',
  authorLogin,
  mergedAt: '2026-12-23T12:00:00Z',
  headSha: 'abc',
  mergeCommitSha: null,
  fileList: [
    {
      path: 'docs/specs/new/spec.md',
      previousPath: 'docs/specs/old/spec.md',
      status: 'renamed',
      lineCount: 1,
    },
    { path: 'src/a.ts', status: 'modified', lineCount: 1 },
  ],
  commentList: [],
});

describe('getMergeFindings', () => {
  it('has the reasons of the row with every question and spec that they count', () => {
    expect(
      getMergeFindings({
        pullRequest: preparePullRequest('owner'),
        humanLoginList: HUMAN_LOGIN_LIST,
        seenKeySet: NO_KEYS,
      }),
    ).toEqual({
      reasonList: [
        {
          code: 'QUESTION_NOT_ANSWERED',
          questionCount: 2,
          tickedCount: 0,
          firstQuestion: 'First?',
        },
        { code: 'MERGED_PAST_REVIEW' },
        { code: 'USER_CAN_NOTICE', capabilityList: ['old'] },
      ],
      questionList: [
        { text: 'First?', heading: null, key: FIRST, isTicked: false },
        { text: 'Second?', heading: 'Open', key: SECOND, isTicked: false },
      ],
      changedSpecList: [{ capability: 'old', path: 'docs/specs/new/spec.md' }],
      isSeen: false,
    });
  });

  it.each(['dependabot[bot]', 'renovate[bot]'])(
    'has nothing for %s, also with marks',
    (authorLogin) => {
      expect(
        getMergeFindings({
          pullRequest: preparePullRequest(authorLogin),
          humanLoginList: HUMAN_LOGIN_LIST,
          seenKeySet: new Set([WHOLE_ROW_KEY, FIRST, SECOND]),
        }),
      ).toEqual({ reasonList: [], questionList: [], changedSpecList: [], isSeen: false });
    },
  );
});

const QUIET = { fileList: [], commentList: [PASSED_REVIEW] };

const getSeenState = (body: string | null, seenKeyList: string[], parts: object = {}) => {
  const { reasonList, questionList, isSeen } = getMergeFindings({
    pullRequest: { ...preparePullRequest('owner'), body, ...parts },
    humanLoginList: HUMAN_LOGIN_LIST,
    seenKeySet: new Set(seenKeyList),
  });
  const [reason] = reasonList;

  return {
    isSeen,
    tickedText: questionList
      .filter(({ isTicked }) => isTicked)
      .map(({ text }) => text)
      .join(' '),
    counts:
      reason !== undefined && 'tickedCount' in reason
        ? `${reason.tickedCount} of ${reason.questionCount}`
        : undefined,
  };
};

describe('a merge with questions', () => {
  const BODY = '- [ ] First?\n- [ ] Second?';

  it.each([
    { name: 'no mark', seenKeyList: [], isSeen: false, tickedText: '', counts: '0 of 2' },
    {
      name: 'one tick',
      seenKeyList: [SECOND],
      isSeen: false,
      tickedText: 'Second?',
      counts: '1 of 2',
    },
    {
      name: 'every tick',
      seenKeyList: [SECOND, FIRST],
      isSeen: true,
      tickedText: 'First? Second?',
      counts: '2 of 2',
    },
    {
      name: 'only a mark of the whole row',
      seenKeyList: [WHOLE_ROW_KEY],
      isSeen: false,
      tickedText: '',
      counts: '0 of 2',
    },
    {
      name: 'a tick of a question that is gone',
      seenKeyList: [FIRST, 'gone'],
      isSeen: false,
      tickedText: 'First?',
      counts: '1 of 2',
    },
  ])('and $name', ({ seenKeyList, isSeen, tickedText, counts }) => {
    expect(getSeenState(BODY, seenKeyList)).toEqual({ isSeen, tickedText, counts });
  });

  it('keeps the ticks when its body gets another order, another heading and a new question', () => {
    const body = '- [ ] Second?\n- [ ] Third?\n## Other\n- [ ] First?';

    expect(getSeenState(body, [FIRST, SECOND])).toEqual({
      isSeen: false,
      tickedText: 'Second? First?',
      counts: '2 of 3',
    });
  });

  it('is seen when its last open question is deleted', () => {
    expect(getSeenState('- [ ] First?', [FIRST])).toMatchObject({ isSeen: true });
  });

  it('loses the tick of a question whose text changes', () => {
    expect(getSeenState('- [ ] First one?', [FIRST])).toEqual({
      isSeen: false,
      tickedText: '',
      counts: '0 of 1',
    });
  });

  it('has a tick for each of two questions with the same text', () => {
    const body = '- [ ] First?\n- [ ] First?';

    expect(getSeenState(body, [`${FIRST}-2`])).toMatchObject({ isSeen: false, counts: '1 of 2' });
    expect(getSeenState(body, [`${FIRST}-2`, FIRST])).toMatchObject({ isSeen: true });
  });
});

describe('a merge without questions', () => {
  it.each([
    { name: 'no mark', seenKeyList: [], isSeen: false },
    { name: 'a mark of the whole row', seenKeyList: [WHOLE_ROW_KEY], isSeen: true },
    { name: 'only a tick of a question that is gone', seenKeyList: [FIRST], isSeen: false },
  ])('and $name', ({ seenKeyList, isSeen }) => {
    expect(getSeenState(null, seenKeyList)).toEqual({
      isSeen,
      tickedText: '',
      counts: undefined,
    });
  });

  it('is not seen by itself after all its boxes were ticked on GitHub', () => {
    const body = '- [x] First?\n- [x] Second?';

    expect(getSeenState(body, [FIRST])).toMatchObject({ isSeen: false });
    expect(getSeenState(body, [FIRST, WHOLE_ROW_KEY])).toMatchObject({ isSeen: true });
  });

  it('and without a reason is never seen', () => {
    expect(getSeenState(null, [WHOLE_ROW_KEY], QUIET)).toMatchObject({ isSeen: false });
  });
});
