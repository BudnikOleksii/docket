import { describe, expect, it } from 'vitest';

import type { ApproveStateOptions, OpenPullRequest } from './get-approve-state';

import { APPROVE_BUTTON, getApproveState } from './get-approve-state';

const FIRST = 'first';
const SECOND = 'second';
const THIRD = 'third';

const preparePullRequest = (values: Partial<OpenPullRequest> = {}): OpenPullRequest => ({
  headSha: FIRST,
  reasonCode: 'APPROVAL_NEEDED',
  headReviewState: 'PASSED',
  hasFailure: false,
  ...values,
});

const getState = (options: Partial<ApproveStateOptions> = {}) =>
  getApproveState({
    pullRequest: preparePullRequest(),
    runningSha: undefined,
    firstSha: FIRST,
    movedRefusal: undefined,
    ...options,
  });

const NOTHING = { button: { kind: APPROVE_BUTTON.None }, move: undefined };
const REFUSAL = { readSha: FIRST, newSha: SECOND };

describe('getApproveState', () => {
  it('offers the shown commit', () => {
    expect(getState()).toEqual({
      button: { kind: APPROVE_BUTTON.Ready, headSha: FIRST },
      move: undefined,
    });
  });

  it.each([
    { state: 'an open one', pullRequest: preparePullRequest() },
    { state: 'one with a failure', pullRequest: preparePullRequest({ hasFailure: true }) },
    { state: 'one without a reason', pullRequest: preparePullRequest({ reasonCode: null }) },
    { state: 'no open one', pullRequest: undefined },
  ])('keeps the button of a running approval on $state', ({ pullRequest }) => {
    expect(getState({ pullRequest, runningSha: FIRST }).button).toEqual({
      kind: APPROVE_BUTTON.Running,
      headSha: FIRST,
    });
  });

  it('has nothing when the answer is no open pull request, also after the head moved', () => {
    expect(getState({ pullRequest: undefined })).toEqual(NOTHING);
    expect(getState({ pullRequest: undefined, movedRefusal: REFUSAL })).toEqual(NOTHING);
  });

  it.each([null, 'DEVIATION_TO_ACCEPT', 'AGENT_STOPPED', 'QUESTION_TO_ANSWER'] as const)(
    'has nothing with the reason %s',
    (reasonCode) => {
      const pullRequest = preparePullRequest({ reasonCode, hasFailure: true });

      expect(getState({ pullRequest, firstSha: undefined })).toEqual(NOTHING);
    },
  );

  it('waits for GitHub while the repository has a failure, also with a moved head', () => {
    const waiting = { kind: APPROVE_BUTTON.WaitsForGitHub };
    const pullRequest = preparePullRequest({ hasFailure: true });

    expect(getState({ pullRequest })).toEqual({ button: waiting, move: undefined });
    expect(getState({ pullRequest, movedRefusal: REFUSAL })).toEqual({
      button: waiting,
      move: REFUSAL,
    });
  });

  it.each([
    { state: 'the old commit', values: {} },
    { state: 'the old commit without a reason', values: { reasonCode: null } },
    {
      state: 'the new commit without a review',
      values: { headSha: SECOND, reasonCode: null, headReviewState: null },
    },
    {
      state: 'the new commit with a review that asks for changes',
      values: {
        headSha: SECOND,
        reasonCode: 'AGENT_STOPPED',
        headReviewState: 'CHANGES_REQUESTED',
      } as const,
    },
  ])('waits for the review after a refusal while the answer has $state', ({ values }) => {
    expect(getState({ pullRequest: preparePullRequest(values), movedRefusal: REFUSAL })).toEqual({
      button: { kind: APPROVE_BUTTON.WaitsForReview, headSha: SECOND },
      move: REFUSAL,
    });
  });

  it('offers the new commit when its review has passed, and keeps the notice', () => {
    const pullRequest = preparePullRequest({ headSha: SECOND });
    const expected = { button: { kind: APPROVE_BUTTON.Ready, headSha: SECOND }, move: REFUSAL };

    expect(getState({ pullRequest })).toEqual(expected);
    expect(getState({ pullRequest, movedRefusal: REFUSAL })).toEqual(expected);
  });

  it('has only the notice when the new commit needs no approval', () => {
    const pullRequest = preparePullRequest({ headSha: SECOND, reasonCode: null });

    expect(getState({ pullRequest })).toEqual({
      button: { kind: APPROVE_BUTTON.None },
      move: REFUSAL,
    });
  });

  it('names the newest commit when the head moved again after the refusal', () => {
    const pullRequest = preparePullRequest({ headSha: THIRD });

    expect(getState({ pullRequest, movedRefusal: REFUSAL }).move).toEqual({
      readSha: FIRST,
      newSha: THIRD,
    });
  });

  it('takes the commit of the last refusal before the first shown one', () => {
    const pullRequest = preparePullRequest({ headSha: SECOND });
    const movedRefusal = { readSha: SECOND, newSha: THIRD };

    expect(getState({ pullRequest, movedRefusal }).move).toEqual(movedRefusal);
  });
});
