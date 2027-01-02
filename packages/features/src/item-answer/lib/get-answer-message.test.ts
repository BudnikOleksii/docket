import { describe, expect, it } from 'vitest';

import type { Attempt, Refusal } from './get-answer-message';

import { ERROR_500 } from '../../../test/api-problems';
import { getAnswerMessage } from './get-answer-message';

const prepareRefusal = (refusal: Partial<Refusal> = {}): Refusal => ({
  code: 'GITHUB_FAILED',
  commentState: 'POSTED',
  labelState: 'SET',
  gitHubFailureCode: 'ACCESS_DENIED',
  ...refusal,
});

const prepareAttempt = (attempt: Partial<Attempt> = {}): Attempt => ({
  body: 'Yes.',
  isResuming: true,
  isRunning: false,
  refusal: prepareRefusal(),
  problem: ERROR_500.problem,
  ...attempt,
});

const RUNNING = { isRunning: true, refusal: undefined };

describe('after one attempt', () => {
  it.each<{ kind: string; refusal: Refusal | undefined }>([
    { kind: 'LABEL_STAYS', refusal: prepareRefusal() },
    { kind: 'LABEL_NOT_KNOWN', refusal: prepareRefusal({ labelState: 'NOT_KNOWN' }) },
    { kind: 'NOT_COUNTED', refusal: prepareRefusal({ code: 'COMMENT_NOT_VALID' }) },
    { kind: 'NOT_POSTED', refusal: prepareRefusal({ commentState: 'NOT_POSTED' }) },
    { kind: 'NOT_POSTED', refusal: prepareRefusal({ code: 'CLOSED', commentState: 'NOT_POSTED' }) },
    { kind: 'NOT_KNOWN', refusal: prepareRefusal({ commentState: 'NOT_KNOWN' }) },
    { kind: 'NOT_KNOWN', refusal: undefined },
  ])('is $kind', ({ kind, refusal }) => {
    expect(getAnswerMessage([prepareAttempt({ refusal })])).toEqual({
      kind,
      refusal,
      problem: ERROR_500.problem,
      isResuming: true,
    });
  });

  it('is nothing before it ends, and without one', () => {
    expect(getAnswerMessage([prepareAttempt(RUNNING)])).toBeUndefined();
    expect(getAnswerMessage([])).toBeUndefined();
  });
});

describe('after a second attempt, only about the label', () => {
  it.each<{ kind: string; refusal: Refusal | undefined }>([
    { kind: 'LABEL_STAYS', refusal: prepareRefusal({ commentState: 'NOT_POSTED' }) },
    { kind: 'LABEL_NOT_KNOWN', refusal: undefined },
    {
      kind: 'STOPPED_AGAIN',
      refusal: prepareRefusal({ code: 'NOT_ANSWERED', commentState: 'NOT_POSTED' }),
    },
  ])('the comment is still posted: $kind', ({ kind, refusal }) => {
    const attemptList = [prepareAttempt(), prepareAttempt({ body: null, refusal })];

    expect(getAnswerMessage(attemptList)?.kind).toBe(kind);
  });
});

describe('while the next attempt runs', () => {
  it('stays when the comment is posted', () => {
    const attemptList = [prepareAttempt(), prepareAttempt({ body: null, ...RUNNING })];

    expect(getAnswerMessage(attemptList)?.kind).toBe('LABEL_STAYS');
  });

  it('goes when it is not', () => {
    const refusal = prepareRefusal({ commentState: 'NOT_POSTED' });

    expect(
      getAnswerMessage([prepareAttempt({ refusal }), prepareAttempt(RUNNING)]),
    ).toBeUndefined();
  });
});
