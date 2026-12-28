import type { HttpException } from '@nestjs/common';

import { Logger } from '@nestjs/common';
import { setImmediate as waitForNextTurn } from 'node:timers/promises';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { IssueState } from '@docket/config/src/decision/issue-state';

import type { GitHubService } from '../github/github.service';
import type { QueueService } from '../queue/queue.service';
import type { SeenService } from '../seen/seen.service';
import type { DecisionRepository } from './decision.repository';

import { IssueStepsService } from './issue-steps.service';
import { IssueService } from './issue.service';

const NOW = new Date('2026-12-24T13:00:00Z');
const REPOSITORY = { owner: 'owner', name: 'demo' };
const ITEM = { ...REPOSITORY, number: 5 };
const TITLE = 'The title of the owner';
const TEXT = 'The text of the owner';
const REQUEST = {
  owner: 'Owner',
  repo: 'demo',
  number: '5',
  itemKey: 'a',
  title: TITLE,
  body: TEXT,
};
const FIRST_NUMBER = 12;
const QUIET = {
  kind: 'MERGED',
  pullRequest: { number: 5 },
  reasonList: [] as object[],
  questionList: [] as { key: string; issueNumber: number | null }[],
  issueNumber: null as number | null,
};
const ROW = { ...QUIET, reasonList: [{ code: 'MERGED_PAST_REVIEW' }] };
const WITH_QUESTIONS = {
  ...ROW,
  questionList: [
    { key: 'a', issueNumber: null },
    { key: 'b', issueNumber: null },
  ],
};
const NO_ISSUE = { issueState: 'NOT_CREATED', issueNumber: null, gitHubFailureCode: null };

class FailureError extends Error {
  override name = 'FailureError';
}

type StepName = 'create' | 'find' | 'finish' | 'start' | 'store';

interface Script {
  state?: object | undefined;
  failureByStep?: Partial<Record<StepName, Error>>;
  stateAfterFailure?: IssueState;
}

type KeepStep = (name: StepName) => Promise<void>;

/** Runs the changes one after the other, as both gateways do. */
const prepareGitHubService = (keepStep: KeepStep, stateAfterFailure: IssueState) => {
  let lastChange: Promise<unknown> = Promise.resolve();
  let nextNumber = FIRST_NUMBER;

  const prepareCreation = () => {
    const creation = {
      repository: REPOSITORY,
      issueState: 'NOT_CREATED' as IssueState,
      create: async () => {
        creation.issueState = stateAfterFailure;
        await keepStep('create');
        creation.issueState = 'CREATED';
        nextNumber += 1;

        return nextNumber - 1;
      },
    };

    return creation;
  };

  const runNext = async (change: () => Promise<unknown>): Promise<unknown> => {
    const running = lastChange.then(change);
    lastChange = running.catch(() => undefined);

    return running;
  };

  return {
    createIssue: vi.fn(
      async (
        { name }: { name: string },
        _request: unknown,
        create: (creation: ReturnType<typeof prepareCreation>) => Promise<unknown>,
      ) =>
        name.toLowerCase() === REPOSITORY.name
          ? runNext(async () => create(prepareCreation()))
          : undefined,
    ),
    getFailureCode: (error: unknown) => (error instanceof FailureError ? error.message : undefined),
  };
};

/** What is stored: the state of the item, with the numbers of the issues that came later. */
const prepareStore = (keepStep: KeepStep, state: object) => {
  const numberByKey = new Map<string, number>();
  const addNumbers = (merged: typeof QUIET) => ({
    ...merged,
    questionList: merged.questionList.map(({ key, issueNumber }) => ({
      key,
      issueNumber: numberByKey.get(key) ?? issueNumber,
    })),
    issueNumber: numberByKey.get('row') ?? merged.issueNumber,
  });

  return {
    findStoredItem: vi.fn(async () => {
      await keepStep('find');

      return {
        repository: REPOSITORY,
        state: 'questionList' in state ? addNumbers(state as typeof QUIET) : state,
      };
    }),
    addIssue: vi.fn(async ({ itemKey, issueNumber }: { itemKey: string; issueNumber: number }) => {
      await keepStep('store');
      numberByKey.set(itemKey, issueNumber);
    }),
  };
};

const prepareDecisionRepository = (keepStep: KeepStep) => {
  const resultList: string[] = [];

  return {
    resultList,
    startIssue: vi.fn(async () => {
      await keepStep('start');
      resultList.push('UNFINISHED');

      return resultList.length - 1;
    }),
    finishIssue: vi.fn(async (id: number, refusalCode?: string) => {
      await keepStep('finish');
      resultList[id] = refusalCode ?? 'CREATED';
    }),
  };
};

/** A gateway, a database and a queue made by hand: they write down each step. */
const startService = ({
  state = WITH_QUESTIONS,
  failureByStep = {},
  stateAfterFailure = 'NOT_CREATED',
}: Script = {}) => {
  const stepList: string[] = [];
  const keepStep: KeepStep = async (name) => {
    stepList.push(name);
    // So that a request at the same time gets its turn.
    await waitForNextTurn();
    const failure = failureByStep[name];

    if (failure !== undefined) {
      throw failure;
    }
  };
  const gitHubService = prepareGitHubService(keepStep, stateAfterFailure);
  const store = prepareStore(keepStep, state);
  const decisionRepository = prepareDecisionRepository(keepStep);
  const issueStepsService = new IssueStepsService(
    gitHubService as unknown as GitHubService,
    store as unknown as QueueService,
    store as unknown as SeenService,
  );

  return {
    service: new IssueService(
      gitHubService as unknown as GitHubService,
      issueStepsService,
      decisionRepository as unknown as DecisionRepository,
    ),
    stepList,
    resultList: decisionRepository.resultList,
    gitHubService,
    store,
    decisionRepository,
    getCreateCount: () => stepList.filter((step) => step === 'create').length,
  };
};

/** The success, or the status and the body of the refusal. */
const getAnswer = async (answer: Promise<unknown>) =>
  answer.catch((error: HttpException) =>
    typeof error.getStatus === 'function'
      ? { status: error.getStatus(), body: error.getResponse() }
      : error,
  );

const createTwice = async ({ service }: ReturnType<typeof startService>) =>
  Promise.all([
    getAnswer(service.create(REQUEST)),
    // The same repository in another case.
    getAnswer(service.create({ ...REQUEST, owner: 'owner', repo: 'Demo' })),
  ]);

const FAILURE = new FailureError('ACCESS_DENIED');
const DATABASE_FAILURE = new Error('The database does not answer');

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('the creation of an issue', () => {
  it.each([
    { name: 'a question', state: WITH_QUESTIONS, itemKey: 'a' },
    { name: 'a row without questions', state: ROW, itemKey: 'row' },
  ])('from $name keeps the attempt, sends and stores the number', async ({ state, itemKey }) => {
    const context = startService({ state });

    expect(await context.service.create({ ...REQUEST, itemKey })).toEqual({
      issueNumber: FIRST_NUMBER,
    });
    expect(context.stepList).toEqual(['start', 'find', 'create', 'store', 'finish']);
    expect(context.gitHubService.createIssue).toHaveBeenCalledWith(
      { owner: 'Owner', name: 'demo', number: 5 },
      { title: TITLE, body: TEXT },
      expect.any(Function),
    );
    expect(context.decisionRepository.startIssue).toHaveBeenCalledWith({ ...ITEM, startedAt: NOW });
    expect(context.store.findStoredItem).toHaveBeenCalledWith({
      ...REPOSITORY,
      number: '5',
    });
    expect(context.store.addIssue).toHaveBeenCalledWith({
      ...ITEM,
      itemKey,
      issueNumber: FIRST_NUMBER,
    });
    expect(context.resultList).toEqual(['CREATED']);
  });

  it.each([
    {
      name: 'an unknown number',
      state: { kind: 'OPEN_ISSUE' },
      status: 404,
      code: 'ITEM_NOT_KNOWN',
    },
    { name: 'an open one', state: { kind: 'OPEN' }, status: 409, code: 'NOT_MERGED' },
    { name: 'a quiet one', state: QUIET, status: 409, code: 'NOT_A_ROW' },
    { name: 'an unknown key', state: ROW, status: 404, code: 'KEY_NOT_KNOWN' },
    {
      name: 'a whole row with questions, also when the row has an issue',
      state: { ...WITH_QUESTIONS, issueNumber: 7 },
      itemKey: 'row',
      status: 409,
      code: 'HAS_QUESTIONS',
    },
  ])('is refused for $name', async ({ state, status, code, itemKey = 'a' }) => {
    const context = startService({ state });

    expect(await getAnswer(context.service.create({ ...REQUEST, itemKey }))).toEqual({
      status,
      body: { ...NO_ISSUE, code },
    });
    expect(context.stepList).toEqual(['start', 'find', 'finish']);
    expect(context.resultList).toEqual([code]);
  });

  it.each([
    {
      name: 'the question',
      state: { ...ROW, questionList: [{ key: 'a', issueNumber: 7 }] },
      itemKey: 'a',
    },
    { name: 'the row', state: { ...ROW, issueNumber: 7 }, itemKey: 'row' },
  ])('is refused when $name has an issue', async ({ state, itemKey }) => {
    const context = startService({ state });

    expect(await getAnswer(context.service.create({ ...REQUEST, itemKey }))).toEqual({
      status: 409,
      body: { ...NO_ISSUE, code: 'ISSUE_EXISTS', issueNumber: 7 },
    });
    expect(context.stepList).toEqual(['start', 'find', 'finish']);
    expect(context.resultList).toEqual(['ISSUE_EXISTS']);
  });

  it.each([
    { name: 'another repository', request: { repo: 'other' } },
    { name: 'no number', request: { number: 'abc' } },
  ])('is no attempt for $name', async ({ request }) => {
    const context = startService();

    expect(await getAnswer(context.service.create({ ...REQUEST, ...request }))).toEqual({
      status: 404,
      body: { ...NO_ISSUE, code: 'ITEM_NOT_KNOWN' },
    });
    expect(context.stepList).toEqual([]);
  });

  it.each(['NOT_CREATED', 'NOT_KNOWN'] as const)(
    'that GitHub does not confirm is %s and stores nothing',
    async (issueState) => {
      const context = startService({
        failureByStep: { create: FAILURE },
        stateAfterFailure: issueState,
      });

      expect(await getAnswer(context.service.create(REQUEST))).toEqual({
        status: 502,
        body: {
          code: 'GITHUB_FAILED',
          issueState,
          issueNumber: null,
          gitHubFailureCode: 'ACCESS_DENIED',
        },
      });
      expect(context.stepList).toEqual(['start', 'find', 'create', 'finish']);
      expect(context.resultList).toEqual(['GITHUB_FAILED']);
    },
  );

  it('whose number cannot be stored says the number, in the answer and in the log', async () => {
    const logError = vi.spyOn(Logger.prototype, 'error').mockReturnValue();
    const context = startService({ failureByStep: { store: DATABASE_FAILURE } });

    expect(await getAnswer(context.service.create(REQUEST))).toEqual({
      status: 500,
      body: {
        code: 'NOT_STORED',
        issueState: 'CREATED',
        issueNumber: FIRST_NUMBER,
        gitHubFailureCode: null,
      },
    });
    expect(context.resultList).toEqual(['NOT_STORED']);
    expect(logError.mock.calls).toEqual([
      ['owner/demo#5: the issue #12 is created, but its number cannot be stored'],
    ]);
  });

  it('is a success also when the result of the attempt cannot be stored', async () => {
    const logError = vi.spyOn(Logger.prototype, 'error').mockReturnValue();
    const { service } = startService({ failureByStep: { finish: DATABASE_FAILURE } });

    expect(await service.create(REQUEST)).toEqual({ issueNumber: FIRST_NUMBER });
    expect(logError.mock.calls).toEqual([
      ['owner/demo#5: the result of the decision 0 cannot be stored'],
    ]);
  });

  it.each(['start', 'find'] as const)(
    'sends nothing when the database fails at the step %s',
    async (step) => {
      const { service, getCreateCount } = startService({
        failureByStep: { [step]: DATABASE_FAILURE },
      });

      await expect(service.create(REQUEST)).rejects.toBe(DATABASE_FAILURE);
      expect(getCreateCount()).toBe(0);
    },
  );
});

describe('a second request for the same key while the first one runs', () => {
  it('gets the number after a success', async () => {
    const context = startService();

    expect(await createTwice(context)).toEqual([
      { issueNumber: FIRST_NUMBER },
      { status: 409, body: { ...NO_ISSUE, code: 'ISSUE_EXISTS', issueNumber: FIRST_NUMBER } },
    ]);
    expect(context.getCreateCount()).toBe(1);
    expect(context.resultList).toEqual(['CREATED', 'ISSUE_EXISTS']);
  });

  it.each<{ name: string; script: Script; code: string }>([
    {
      name: 'was refused by GitHub',
      script: { failureByStep: { create: FAILURE } },
      code: 'GITHUB_FAILED',
    },
    {
      name: 'got no answer',
      script: { failureByStep: { create: FAILURE }, stateAfterFailure: 'NOT_KNOWN' },
      code: 'GITHUB_FAILED',
    },
    {
      name: 'has a number that is not stored',
      script: { failureByStep: { store: DATABASE_FAILURE } },
      code: 'NOT_STORED',
    },
  ])('gets the same refusal when the first $name', async ({ script, code }) => {
    vi.spyOn(Logger.prototype, 'error').mockReturnValue();
    const context = startService(script);
    const [first, second] = await createTwice(context);

    expect(first).toMatchObject({ body: { code } });
    expect(second).toEqual(first);
    expect(context.getCreateCount()).toBe(1);
    expect(context.resultList).toEqual([code, code]);
  });

  it('gets the same refusal when the first is refused by Docket', async () => {
    const context = startService({ state: QUIET });
    const [first, second] = await createTwice(context);

    expect(first).toMatchObject({ body: { code: 'NOT_A_ROW' } });
    expect(second).toEqual(first);
  });

  it('is an error when the first is one, and sends nothing', async () => {
    const context = startService({ failureByStep: { find: DATABASE_FAILURE } });

    expect(await createTwice(context)).toEqual([DATABASE_FAILURE, DATABASE_FAILURE]);
    expect(context.getCreateCount()).toBe(0);
  });
});

describe('another request', () => {
  it('for another question at the same time creates its own issue', async () => {
    const context = startService();

    expect(
      await Promise.all([
        context.service.create(REQUEST),
        context.service.create({ ...REQUEST, itemKey: 'b' }),
      ]),
    ).toEqual([{ issueNumber: FIRST_NUMBER }, { issueNumber: FIRST_NUMBER + 1 }]);
    expect(context.resultList).toEqual(['CREATED', 'CREATED']);
  });

  it('after a failure is a new decision and may create one', async () => {
    const failureByStep: Script['failureByStep'] = { create: FAILURE };
    const context = startService({ failureByStep, stateAfterFailure: 'NOT_KNOWN' });
    await getAnswer(context.service.create(REQUEST));
    delete failureByStep.create;

    expect(await context.service.create(REQUEST)).toEqual({ issueNumber: FIRST_NUMBER });
    expect(context.resultList).toEqual(['GITHUB_FAILED', 'CREATED']);
  });

  it('after a success is refused with the number', async () => {
    const context = startService();
    await context.service.create(REQUEST);

    expect(await getAnswer(context.service.create(REQUEST))).toMatchObject({
      status: 409,
      body: { code: 'ISSUE_EXISTS', issueNumber: FIRST_NUMBER },
    });
    expect(context.getCreateCount()).toBe(1);
  });
});
