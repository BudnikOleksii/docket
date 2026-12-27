import type { HttpException } from '@nestjs/common';

import { Logger } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { CommentState } from '@docket/config/src/decision/comment-state';
import type { LabelState } from '@docket/config/src/decision/label-state';

import type { GitHubService } from '../github/github.service';
import type { QueueService } from '../queue/queue.service';
import type { DecisionRepository } from './decision.repository';

import { CommentService } from './comment.service';

const TEXT = 'Accept both.';
const REPOSITORY = { owner: 'owner', name: 'demo' };
const REQUEST = { owner: 'Owner', repo: 'demo', number: '6', body: TEXT, isResuming: true };
const NOW = new Date('2026-12-24T13:00:00Z');
const DECISION_ID = 7;

class FailureError extends Error {
  override name = 'FailureError';
}

interface Script {
  head?: { isPullRequest?: boolean; isOpen?: boolean } | null;
  labelState?: LabelState;
  /** Of the step with this name. */
  failureByStep?: Partial<Record<string, Error>>;
  commentStateAfterFailure?: CommentState;
  labelStateAfterFailure?: LabelState;
  authorLogin?: string | null;
  isStopAnswered?: boolean;
}

const FAILURE = new FailureError('ACCESS_DENIED');

/** An item made by hand: its answers are given in advance, and it writes down each step. */
const startService = ({
  head = {},
  labelState = 'SET',
  failureByStep = {},
  commentStateAfterFailure = 'NOT_POSTED',
  labelStateAfterFailure = 'SET',
  authorLogin = 'owner',
  isStopAnswered = true,
}: Script = {}) => {
  const stepList: string[] = [];
  const keepStep = (name: string): void => {
    stepList.push(name);
    const failure = failureByStep[name];

    if (failure !== undefined) {
      throw failure;
    }
  };
  const item = {
    repository: REPOSITORY,
    commentState: 'NOT_POSTED' as CommentState,
    labelState: 'NOT_KNOWN' as LabelState,
    readHead: async () => {
      keepStep('head');
      item.labelState = head === null ? 'NOT_KNOWN' : labelState;

      return head === null ? undefined : { isPullRequest: false, isOpen: true, ...head };
    },
    read: async () => {
      keepStep('read');

      return { item: {}, rules: {} };
    },
    postComment: async () => {
      item.commentState = commentStateAfterFailure;
      keepStep('comment');
      item.commentState = 'POSTED';

      return { authorLogin };
    },
    removeNeedsHuman: async () => {
      item.labelState = labelStateAfterFailure;
      keepStep('remove');
      item.labelState = 'NOT_SET';
    },
    store: async () => {
      keepStep('store');
    },
  };
  const gitHubService = {
    answerItem: vi.fn(
      async (
        { name }: { name: string },
        _request: unknown,
        answer: (value: typeof item) => Promise<unknown>,
      ) => (name === REPOSITORY.name ? answer(item) : undefined),
    ),
    getFailureCode: (error: unknown) => (error instanceof FailureError ? error.message : undefined),
  };
  const queueService = {
    checkIsStopAnswered: () => isStopAnswered,
    checkIsOwner: (login: string | null) => login === 'owner',
  };
  const decisionRepository = {
    startComment: vi.fn(async () => {
      keepStep('start');

      return DECISION_ID;
    }),
    finishComment: vi.fn(async () => {
      keepStep('finish');
    }),
  };
  const service = new CommentService(
    gitHubService as unknown as GitHubService,
    queueService as unknown as QueueService,
    decisionRepository as unknown as DecisionRepository,
  );

  return { service, stepList, decisionRepository, gitHubService };
};

const getRefusal = async (answer: Promise<unknown>) =>
  answer.then(
    () => undefined,
    (error: HttpException) => ({ status: error.getStatus(), body: error.getResponse() }),
  );

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('an answer', () => {
  it('posts the comment, then removes the label, and keeps the new state', async () => {
    const { service, stepList, decisionRepository, gitHubService } = startService();

    expect(await service.comment(REQUEST)).toEqual({ isResumed: true });
    expect(stepList).toEqual(['start', 'head', 'read', 'comment', 'remove', 'store', 'finish']);
    expect(gitHubService.answerItem).toHaveBeenCalledWith(
      { owner: 'Owner', name: 'demo', number: 6 },
      { body: TEXT, isResuming: true },
      expect.any(Function),
    );
    expect(decisionRepository.startComment).toHaveBeenCalledWith({
      ...REPOSITORY,
      number: 6,
      startedAt: NOW,
    });
    expect(decisionRepository.finishComment).toHaveBeenCalledWith({
      id: DECISION_ID,
      hasText: true,
    });
  });

  it('leaves the label when nobody asked for its removal, on a pull request too', async () => {
    const { service, stepList } = startService({ head: { isPullRequest: true } });

    expect(await service.comment({ ...REQUEST, isResuming: false })).toEqual({ isResumed: false });
    expect(stepList).toEqual(['start', 'head', 'read', 'comment', 'store', 'finish']);
  });

  it('removes nothing when the label was not there', async () => {
    const { service, stepList } = startService({ labelState: 'NOT_SET' });

    expect(await service.comment(REQUEST)).toEqual({ isResumed: true });
    expect(stepList).not.toContain('remove');
  });
});

describe('a refusal', () => {
  it.each<{ code: string; status: number; script: Script; labelState?: string }>([
    { code: 'ITEM_NOT_KNOWN', status: 404, script: { head: null }, labelState: 'NOT_KNOWN' },
    { code: 'CLOSED', status: 409, script: { head: { isOpen: false } } },
    {
      code: 'CLOSED',
      status: 409,
      script: { head: { isOpen: false, isPullRequest: true } },
    },
    { code: 'NOT_AN_ISSUE', status: 409, script: { head: { isPullRequest: true } } },
  ])('is $code before anything is read or written', async (testCase) => {
    const { code, status, script, labelState = 'SET' } = testCase;
    const { service, stepList, decisionRepository } = startService(script);

    expect(await getRefusal(service.comment(REQUEST))).toEqual({
      status,
      body: { code, commentState: 'NOT_POSTED', labelState, gitHubFailureCode: null },
    });
    expect(stepList).toEqual(['start', 'head', 'finish']);
    expect(decisionRepository.finishComment).toHaveBeenCalledWith({
      id: DECISION_ID,
      hasText: true,
      refusalCode: code,
    });
  });

  it.each([
    { name: 'a number that is none', request: { number: 'abc' } },
    { name: 'a number that no column takes', request: { number: '2147483648' } },
    { name: 'a repository that is not read', request: { repo: 'other' } },
  ])('is no attempt for $name', async ({ request }) => {
    const { service, stepList } = startService();

    expect(await getRefusal(service.comment({ ...REQUEST, ...request }))).toEqual({
      status: 404,
      body: {
        code: 'ITEM_NOT_KNOWN',
        commentState: 'NOT_POSTED',
        labelState: 'NOT_KNOWN',
        gitHubFailureCode: null,
      },
    });
    expect(stepList).toEqual([]);
  });

  it('keeps the label for a comment that does not count, but keeps the comment', async () => {
    const { service, stepList } = startService({ authorLogin: 'stranger' });

    expect(await getRefusal(service.comment(REQUEST))).toEqual({
      status: 409,
      body: {
        code: 'COMMENT_NOT_VALID',
        commentState: 'POSTED',
        labelState: 'SET',
        gitHubFailureCode: null,
      },
    });
    expect(stepList).toEqual(['start', 'head', 'read', 'comment', 'store', 'finish']);
  });
});

describe('a failure of GitHub', () => {
  it.each<{ step: string; script: Script; states: object; stepList: string[] }>([
    {
      step: 'head',
      script: {},
      states: { commentState: 'NOT_POSTED', labelState: 'NOT_KNOWN' },
      stepList: ['start', 'head', 'finish'],
    },
    {
      step: 'read',
      script: {},
      states: { commentState: 'NOT_POSTED', labelState: 'SET' },
      stepList: ['start', 'head', 'read', 'finish'],
    },
    {
      step: 'comment',
      script: { commentStateAfterFailure: 'NOT_KNOWN' },
      states: { commentState: 'NOT_KNOWN', labelState: 'SET' },
      stepList: ['start', 'head', 'read', 'comment', 'finish'],
    },
    {
      step: 'remove',
      script: { labelStateAfterFailure: 'NOT_KNOWN' },
      states: { commentState: 'POSTED', labelState: 'NOT_KNOWN' },
      stepList: ['start', 'head', 'read', 'comment', 'remove', 'store', 'finish'],
    },
  ])('at the step $step ends the attempt with both states', async (testCase) => {
    const { step, script, states, stepList: expected } = testCase;
    const { service, stepList } = startService({ ...script, failureByStep: { [step]: FAILURE } });

    expect(await getRefusal(service.comment(REQUEST))).toEqual({
      status: 502,
      body: { code: 'GITHUB_FAILED', gitHubFailureCode: 'ACCESS_DENIED', ...states },
    });
    expect(stepList).toEqual(expected);
  });

  it('is not another error, which goes on', async () => {
    const { service } = startService({ failureByStep: { read: new Error('a defect') } });

    await expect(service.comment(REQUEST)).rejects.toThrow('a defect');
  });
});

describe('a request without a text', () => {
  const REMOVAL_REQUEST = { ...REQUEST, body: null };

  it('only removes the label of an issue that is answered', async () => {
    const { service, stepList, decisionRepository } = startService();

    expect(await service.comment(REMOVAL_REQUEST)).toEqual({ isResumed: true });
    expect(stepList).toEqual(['start', 'head', 'read', 'remove', 'store', 'finish']);
    expect(decisionRepository.finishComment).toHaveBeenCalledWith({
      id: DECISION_ID,
      hasText: false,
    });
  });

  it('removes nothing when the agent has stopped again', async () => {
    const { service, stepList } = startService({ isStopAnswered: false });

    expect(await getRefusal(service.comment(REMOVAL_REQUEST))).toEqual({
      status: 409,
      body: {
        code: 'NOT_ANSWERED',
        commentState: 'NOT_POSTED',
        labelState: 'SET',
        gitHubFailureCode: null,
      },
    });
    expect(stepList).toEqual(['start', 'head', 'read', 'finish']);
  });

  it.each([true, false])(
    'is a success when the label is gone, with a comment that is newer: %s',
    async (isStopAnswered) => {
      const { service, stepList, decisionRepository } = startService({
        isStopAnswered,
        labelState: 'NOT_SET',
      });

      expect(await service.comment(REMOVAL_REQUEST)).toEqual({ isResumed: true });
      expect(stepList).toEqual(['start', 'head', 'read', 'store', 'finish']);
      expect(decisionRepository.finishComment).toHaveBeenCalledWith({
        id: DECISION_ID,
        hasText: false,
      });
    },
  );
});

describe('the database', () => {
  it('comes first: without its row nothing is asked', async () => {
    const { service, stepList } = startService({ failureByStep: { start: new Error('gone') } });

    await expect(service.comment(REQUEST)).rejects.toThrow('gone');
    expect(stepList).toEqual(['start']);
  });

  it.each(['store', 'finish'])(
    'does not change the answer when it fails at the step %s, and no line has the text',
    async (step) => {
      const logError = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
      const { service } = startService({ failureByStep: { [step]: new Error(TEXT) } });

      expect(await service.comment(REQUEST)).toEqual({ isResumed: true });
      expect(logError).toHaveBeenCalledExactlyOnceWith(
        expect.stringMatching(/^owner\/demo#6: .* cannot be stored$/u),
      );
      expect(JSON.stringify(logError.mock.calls)).not.toContain(TEXT);
    },
  );
});
