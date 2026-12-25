import { describe, expect, it } from 'vitest';

import { getMergeFindings, getReasonList } from './merge-reasons';

const HUMAN_LOGIN_LIST = ['owner'];

const preparePullRequest = (authorLogin: string) => ({
  number: 1,
  title: 'title',
  url: 'https://github.com/owner/demo/pull/1',
  body: '- [ ] First?\n## Open\n- [ ] Second?',
  authorLogin,
  mergedAt: '2026-12-23T12:00:00Z',
  headSha: 'abc',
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
    const options = {
      pullRequest: preparePullRequest('owner'),
      humanLoginList: HUMAN_LOGIN_LIST,
    };
    const findings = getMergeFindings(options);

    expect(findings).toEqual({
      reasonList: [
        { code: 'QUESTION_NOT_ANSWERED', questionCount: 2, firstQuestion: 'First?' },
        { code: 'MERGED_PAST_REVIEW' },
        { code: 'USER_CAN_NOTICE', capabilityList: ['old'] },
      ],
      questionList: [
        { text: 'First?', heading: null },
        { text: 'Second?', heading: 'Open' },
      ],
      changedSpecList: [{ capability: 'old', path: 'docs/specs/new/spec.md' }],
    });
    expect(getReasonList(options)).toEqual(findings.reasonList);
  });

  it.each(['dependabot[bot]', 'renovate[bot]'])('has nothing for %s', (authorLogin) => {
    expect(
      getMergeFindings({
        pullRequest: preparePullRequest(authorLogin),
        humanLoginList: HUMAN_LOGIN_LIST,
      }),
    ).toEqual({ reasonList: [], questionList: [], changedSpecList: [] });
  });
});
