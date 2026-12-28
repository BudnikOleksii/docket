import { describe, expect, it } from 'vitest';

import { getCommentProblem, MARKER_START } from '@docket/config/src/decision/comment-text';

import { getIssueText } from './get-issue-text';

const MERGE_COMMIT_SHA = '6ac359535809a1bb5ac02feb70741d8b1225a4da';
const NUMBER = 196;

describe('getIssueText', () => {
  it('names the pull request, its merge commit and the question as a quote', () => {
    expect(
      getIssueText({ number: NUMBER, mergeCommitSha: MERGE_COMMIT_SHA, question: 'Is it fine?' }),
    ).toBe(`Pull request #196, merge commit ${MERGE_COMMIT_SHA}\n\n> Is it fine?`);
  });

  it('has only the pull request and its merge commit for a whole row', () => {
    expect(getIssueText({ number: NUMBER, mergeCommitSha: MERGE_COMMIT_SHA })).toBe(
      `Pull request #196, merge commit ${MERGE_COMMIT_SHA}`,
    );
  });

  it('leaves out a merge commit that is not known, and keeps the Markdown', () => {
    const question = '**Works** with <b> and [link](https://example.com)?';

    expect(getIssueText({ number: 5, mergeCommitSha: null, question })).toBe(
      `Pull request #5\n\n> ${question}`,
    );
  });

  it('can be sent when the question is the marker of an agent', () => {
    const text = getIssueText({
      number: 5,
      mergeCommitSha: null,
      question: `${MARKER_START}x -->`,
    });

    expect(text).toBe('Pull request #5\n\n> <!-- afk:x -->');
    expect(getCommentProblem(text)).toBeUndefined();
  });
});
