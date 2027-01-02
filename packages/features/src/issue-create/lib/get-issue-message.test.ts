import { describe, expect, it } from 'vitest';

import type { Attempt, Refusal } from './get-issue-message';

import { ERROR_500 } from '../../../test/api-problems';
import { checkCanCreate, getIssueMessage, ISSUE_MESSAGE } from './get-issue-message';

const ISSUE_NUMBER = 12;
const OTHER_NUMBER = 13;

const REFUSAL: Refusal = {
  code: 'GITHUB_FAILED',
  issueState: 'NOT_CREATED',
  issueNumber: null,
  gitHubFailureCode: 'ACCESS_DENIED',
};

const prepareAttempt = (refusal?: Partial<Refusal>): Attempt => ({
  isRunning: false,
  isCreated: false,
  refusal: refusal && { ...REFUSAL, ...refusal },
  problem: ERROR_500.problem,
});

const RUNNING: Attempt = { ...prepareAttempt(), isRunning: true };
const CREATED: Attempt = { ...prepareAttempt(), isCreated: true };

describe('getIssueMessage', () => {
  it.each<{ name: string; storedNumber: number | null; attempt: Attempt | undefined }>([
    { name: 'without an attempt', storedNumber: null, attempt: undefined },
    { name: 'while one runs', storedNumber: null, attempt: RUNNING },
    { name: 'while one runs and the number is there', storedNumber: 12, attempt: RUNNING },
    { name: 'after a success', storedNumber: null, attempt: CREATED },
  ])('is nothing $name', ({ storedNumber, attempt }) => {
    expect(getIssueMessage({ storedNumber, attempt })).toBeUndefined();
  });

  it.each<{ name: string; storedNumber: number | null; attempt: Attempt | undefined }>([
    { name: 'the stored answer has a number', storedNumber: ISSUE_NUMBER, attempt: undefined },
    {
      name: 'the number came after a failure',
      storedNumber: ISSUE_NUMBER,
      attempt: prepareAttempt(),
    },
    {
      name: 'the number came after it was not kept',
      storedNumber: ISSUE_NUMBER,
      attempt: prepareAttempt({ code: 'NOT_STORED', issueNumber: OTHER_NUMBER }),
    },
    {
      name: 'the API says so',
      storedNumber: null,
      attempt: prepareAttempt({ code: 'ISSUE_EXISTS', issueNumber: ISSUE_NUMBER }),
    },
  ])('names the issue that is there when $name', ({ storedNumber, attempt }) => {
    const message = getIssueMessage({ storedNumber, attempt });

    expect(message).toMatchObject({ kind: ISSUE_MESSAGE.Exists, issueNumber: ISSUE_NUMBER });
    expect(checkCanCreate(message)).toBe(false);
  });

  it('names the issue whose number was not kept, and offers no second one', () => {
    const refusal = { code: 'NOT_STORED', issueState: 'CREATED', issueNumber: 12 } as const;
    const message = getIssueMessage({ storedNumber: null, attempt: prepareAttempt(refusal) });

    expect(message).toMatchObject({ kind: ISSUE_MESSAGE.NotStored, issueNumber: ISSUE_NUMBER });
    expect(checkCanCreate(message)).toBe(false);
  });

  it.each<{ name: string; refusal: Partial<Refusal> | undefined; kind: string }>([
    { name: 'a refusal of GitHub', refusal: {}, kind: ISSUE_MESSAGE.NotCreated },
    {
      name: 'a changed pull request',
      refusal: { code: 'KEY_NOT_KNOWN' },
      kind: ISSUE_MESSAGE.NotCreated,
    },
    { name: 'a lost answer', refusal: { issueState: 'NOT_KNOWN' }, kind: ISSUE_MESSAGE.NotKnown },
    { name: 'no answer that can be read', refusal: undefined, kind: ISSUE_MESSAGE.NotKnown },
    {
      name: 'an issue without its number',
      refusal: { code: 'NOT_STORED', issueState: 'CREATED' },
      kind: ISSUE_MESSAGE.NotKnown,
    },
  ])('says what happened after $name, and the owner can try again', ({ refusal, kind }) => {
    const message = getIssueMessage({ storedNumber: null, attempt: prepareAttempt(refusal) });

    expect(message?.kind).toBe(kind);
    expect(checkCanCreate(message)).toBe(true);
  });

  it('gives the problem of an attempt without a refusal', () => {
    expect(getIssueMessage({ storedNumber: null, attempt: prepareAttempt() })).toEqual({
      kind: ISSUE_MESSAGE.NotKnown,
      refusal: undefined,
      problem: ERROR_500.problem,
    });
  });
});
