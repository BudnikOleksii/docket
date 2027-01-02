import { describe, expect, it } from 'vitest';

import type { Adding, FormStateOptions, Refusal } from './get-form-state';

import { ERROR_500 } from '../../../test/api-problems';
import { getFormState } from './get-form-state';

const DEMO = { owner: 'owner', name: 'demo' };
const OTHER = { owner: 'owner', name: 'other' };
const ADDRESS = 'https://github.com/owner/demo';

const prepareAdding = (adding: Partial<Adding> = {}): Adding => ({
  ...DEMO,
  text: 'owner/demo',
  isRunning: false,
  isAdded: false,
  refusal: undefined,
  apiProblem: ERROR_500.problem,
  ...adding,
});

const prepareRefusal = (refusal: Partial<Refusal>): Refusal => ({
  code: 'GITHUB_FAILED',
  repository: null,
  gitHubFailureCode: null,
  ...refusal,
});

const getState = (options: Partial<FormStateOptions> = {}) =>
  getFormState({ typed: undefined, adding: undefined, repositoryList: [OTHER], ...options });

describe('getFormState', () => {
  it('is an empty field at first', () => {
    expect(getState()).toEqual({ text: '', running: undefined, problem: undefined });
  });

  it('has the sent text while Docket reads, whatever the list has', () => {
    const adding = prepareAdding({ text: ADDRESS, isRunning: true });

    expect(getState({ adding, repositoryList: [DEMO] })).toMatchObject({
      text: ADDRESS,
      running: DEMO,
      problem: undefined,
    });
  });

  it('is empty after a success', () => {
    expect(getState({ adding: prepareAdding({ isAdded: true }) })).toEqual(getState());
  });

  it.each<{ refusal: Partial<Refusal> | undefined; problem: object }>([
    {
      refusal: undefined,
      problem: { reason: 'NOT_KNOWN', repository: DEMO, apiProblem: ERROR_500.problem },
    },
    {
      refusal: { code: 'RECORDED_DATA' },
      problem: { reason: 'RECORDED_DATA', repository: DEMO },
    },
    {
      refusal: { code: 'ALREADY_LISTED', repository: OTHER },
      problem: { reason: 'ALREADY_LISTED', repository: OTHER },
    },
    {
      refusal: { code: 'ALREADY_LISTED' },
      problem: { reason: 'ALREADY_LISTED', repository: DEMO },
    },
    { refusal: {}, problem: { reason: 'ANSWER_NOT_READABLE', repository: DEMO } },
    ...(
      [
        'GITHUB_NOT_ANSWERING',
        'TOKEN_REFUSED',
        'LIMIT_REACHED',
        'ACCESS_DENIED',
        'CONFIG_NOT_READABLE',
        'ANSWER_NOT_READABLE',
      ] as const
    ).map((gitHubFailureCode) => ({
      refusal: { gitHubFailureCode },
      problem: { reason: gitHubFailureCode, repository: DEMO },
    })),
  ])('says $problem.reason after $refusal, also for an address', ({ refusal, problem }) => {
    const adding = prepareAdding({ text: ADDRESS, refusal: refusal && prepareRefusal(refusal) });

    expect(getState({ adding })).toEqual({ text: ADDRESS, running: undefined, problem });
  });

  it('has the reason only for the text of the attempt', () => {
    const adding = prepareAdding();

    expect(getState({ adding, typed: { text: 'owner/dem', isRejected: false } })).toEqual({
      text: 'owner/dem',
      running: undefined,
      problem: undefined,
    });
    expect(getState({ adding, typed: { text: '', isRejected: false } }).text).toBe('');
  });

  it('says that a rejected text is no repository, also after another failure', () => {
    expect(
      getState({ adding: prepareAdding(), typed: { text: 'demo', isRejected: true } }),
    ).toMatchObject({ text: 'demo', problem: { reason: 'NOT_A_REPOSITORY' } });
  });

  it('is empty as soon as the list has what was not known', () => {
    expect(
      getState({ adding: prepareAdding(), repositoryList: [{ owner: 'Owner', name: 'Demo' }] }),
    ).toEqual(getState());
  });

  it('keeps a refusal although the list has the repository', () => {
    const adding = prepareAdding({ refusal: prepareRefusal({ code: 'ALREADY_LISTED' }) });

    expect(getState({ adding, repositoryList: [DEMO] })).toMatchObject({
      text: 'owner/demo',
      problem: { reason: 'ALREADY_LISTED' },
    });
  });
});
