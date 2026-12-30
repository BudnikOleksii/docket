import { setTimeout as wait } from 'node:timers/promises';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { RepositoryName } from '@docket/config/src/repository/repository-name';

import type { GitHubClient } from './github-client';
import type { GitHubRepository } from './github.repository';
import type { RepositoryListRepository } from './repository-list.repository';

import { GitHubError } from './github-error';
import { LiveGitHubGateway } from './live-github-gateway';

const KEY = { owner: 'owner', name: 'demo', number: 5 };

const REQUEST = { body: 'Yes.', isResuming: true };

const ISSUE_REQUEST = { title: 'Fix it', body: 'Broken.' };

const ISSUE_NUMBER = 12;

const CHANGE_MS = 20;

const CONFIG = {
  humans: ['owner'],
  labels: { approved: 'approved', needsHuman: 'needs human', needsInput: 'needs input' },
  riskyPaths: [],
};

/** The list has only `owner/demo`. */
const findEntry = async ({ owner, name }: RepositoryName) =>
  `${owner}/${name}`.toLowerCase() === 'owner/demo'
    ? { id: 1, owner: 'owner', name: 'demo' }
    : undefined;

const createGateway = (
  gitHubRepository: object = {},
  client: object = {},
  repositoryListRepository: object = { findEntry },
): LiveGitHubGateway =>
  new LiveGitHubGateway({
    client: client as unknown as GitHubClient,
    gitHubRepository: gitHubRepository as unknown as GitHubRepository,
    repositoryListRepository: repositoryListRepository as unknown as RepositoryListRepository,
    moveMarks: vi.fn(),
    maxWaitMs: 0,
  });

describe('LiveGitHubGateway', () => {
  it('does not shut down before a change of a pull request ends, also when nobody waits for its answer', async () => {
    const gateway = createGateway();
    const stepList: string[] = [];
    const change = gateway.changePullRequest(KEY, async () => {
      await wait(CHANGE_MS);
      stepList.push('the change ends');
    });
    await gateway.beforeApplicationShutdown();
    stepList.push('the shutdown goes on');
    await change;

    expect(stepList).toEqual(['the change ends', 'the shutdown goes on']);
  });

  it('runs an answer after an approval of the same item, and the shutdown waits for both', async () => {
    const gateway = createGateway();
    const stepList: string[] = [];
    const approval = gateway.changePullRequest(KEY, async () => {
      await wait(CHANGE_MS);
      stepList.push('the approval ends');
    });
    const answer = gateway.answerItem(KEY, REQUEST, async () => {
      stepList.push('the answer begins');
      await wait(CHANGE_MS);
      stepList.push('the answer ends');
    });
    await gateway.beforeApplicationShutdown();
    stepList.push('the shutdown goes on');
    await Promise.all([approval, answer]);

    expect(stepList).toEqual([
      'the approval ends',
      'the answer begins',
      'the answer ends',
      'the shutdown goes on',
    ]);
  });

  it('changes nothing in a repository that it does not read', async () => {
    expect(
      await createGateway().changePullRequest({ ...KEY, name: 'other' }, async () => 'changed'),
    ).toBeUndefined();
    expect(
      await createGateway().answerItem({ ...KEY, name: 'other' }, REQUEST, async () => 'answered'),
    ).toBeUndefined();
  });

  it('gives the stored data of a repository, however old it is, and asks GitHub for nothing', async () => {
    const readAt = new Date('2026-01-01T00:00:00Z');
    const config = Buffer.from(JSON.stringify(CONFIG)).toString('base64');
    const stored = {
      id: 1,
      readAt,
      failure: null,
      answers: { config: { data: { content: config, encoding: 'base64' } } },
      itemList: [],
    };
    const findListedByName = vi.fn(async (key: RepositoryName) => {
      const entry = await findEntry(key);

      return entry && { ...stored, ...entry };
    });
    const gateway = createGateway({ findListedByName });
    const options = { owner: 'Owner', name: 'DEMO', mergedSince: readAt };

    expect(await gateway.findStoredRepository(options)).toMatchObject({
      repository: { owner: 'owner', name: 'demo' },
      readAt: readAt.toISOString(),
      failure: null,
      pullRequestList: [],
    });
    expect(findListedByName).toHaveBeenCalledTimes(1);
    expect(await gateway.findStoredRepository({ ...options, name: 'other' })).toBeUndefined();
  });
});

describe('the place of a change in the queue', () => {
  it.each([KEY, { ...KEY, owner: 'Owner', name: 'DEMO' }])(
    'is the one of its request, also when the list is slow for the first one, with $owner/$name',
    async (secondKey) => {
      const findSlowly = vi.fn(findEntry).mockImplementationOnce(async (key) => {
        await wait(CHANGE_MS);

        return findEntry(key);
      });
      const gateway = createGateway({}, {}, { findEntry: findSlowly });
      const stepList: string[] = [];
      const first = gateway.changePullRequest(KEY, async () => stepList.push('first'));
      const second = gateway.createIssue(secondKey, ISSUE_REQUEST, async () =>
        stepList.push('second'),
      );
      await Promise.all([first, second]);

      expect(stepList).toEqual(['first', 'second']);
    },
  );

  it('is free for the next one after a change in a repository that is not in the list', async () => {
    const findNothingFirst = vi.fn(findEntry).mockResolvedValueOnce(undefined);
    const gateway = createGateway({}, {}, { findEntry: findNothingFirst });
    const change = vi.fn(async () => 'changed');
    const answerList = await Promise.all([
      gateway.changePullRequest(KEY, change),
      gateway.changePullRequest(KEY, async () => 'next'),
    ]);

    expect(answerList).toEqual([undefined, 'next']);
    expect(change).not.toHaveBeenCalled();
  });
});

const NOW = new Date('2026-12-24T13:00:00Z');
const LIMIT_END = new Date('2026-12-24T13:10:00Z');

const startCreation = ({
  limitEndsAt = null,
  create = async () => ISSUE_NUMBER,
}: { limitEndsAt?: Date | null; create?: () => Promise<number> } = {}) => {
  const saveFailure = vi.fn();
  const createIssueClient = vi.fn(() => ({ create }));
  const failure = limitEndsAt && { code: 'LIMIT_REACHED', since: NOW, limitEndsAt };
  const gateway = createGateway(
    { findById: async () => ({ id: 1, failure, itemList: [] }), saveFailure },
    { createIssueClient },
  );

  return { gateway, createIssueClient, saveFailure };
};

/** What the creation gave or threw, and what it says about the issue. */
const createIssue = async (gateway: LiveGitHubGateway) =>
  gateway.createIssue({ ...KEY, owner: 'Owner' }, ISSUE_REQUEST, async (creation) => {
    const before = creation.issueState;
    const result = await creation.create().catch((error: unknown) => error);

    return { before, result, after: creation.issueState, repository: creation.repository };
  });

describe('the creation of an issue', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('is one write in the repository as Docket is told to read it', async () => {
    const { gateway, createIssueClient, saveFailure } = startCreation();

    expect(await createIssue(gateway)).toEqual({
      before: 'NOT_CREATED',
      result: ISSUE_NUMBER,
      after: 'CREATED',
      repository: { owner: 'owner', name: 'demo' },
    });
    expect(createIssueClient).toHaveBeenCalledTimes(1);
    expect(createIssueClient).toHaveBeenCalledWith({
      owner: 'owner',
      name: 'demo',
      ...ISSUE_REQUEST,
    });
    expect(saveFailure).not.toHaveBeenCalled();
  });

  it('waits for a change of the same pull request, and the shutdown waits for it', async () => {
    const stepList: string[] = [];
    const { gateway } = startCreation({
      create: async () => {
        stepList.push('the creation begins');
        await wait(CHANGE_MS);
        stepList.push('the creation ends');

        return ISSUE_NUMBER;
      },
    });
    const approval = gateway.changePullRequest(KEY, async () => {
      await wait(CHANGE_MS);
      stepList.push('the approval ends');
    });
    const creation = createIssue(gateway);
    await gateway.beforeApplicationShutdown();
    stepList.push('the shutdown goes on');
    await Promise.all([approval, creation]);

    expect(stepList).toEqual([
      'the approval ends',
      'the creation begins',
      'the creation ends',
      'the shutdown goes on',
    ]);
  });

  it('sends nothing during a limit', async () => {
    const create = vi.fn(async () => ISSUE_NUMBER);
    const { gateway } = startCreation({ limitEndsAt: LIMIT_END, create });

    expect(await createIssue(gateway)).toMatchObject({
      result: { code: 'LIMIT_REACHED' },
      after: 'NOT_CREATED',
    });
    expect(create).not.toHaveBeenCalled();
  });

  it('keeps a limit that it meets', async () => {
    const { gateway, saveFailure } = startCreation({
      create: async () => {
        throw new GitHubError({ code: 'LIMIT_REACHED', status: 403, limitEndsAt: LIMIT_END });
      },
    });

    expect(await createIssue(gateway)).toMatchObject({
      result: { code: 'LIMIT_REACHED' },
      after: 'NOT_CREATED',
    });
    expect(saveFailure).toHaveBeenCalledWith({
      repositoryId: 1,
      code: 'LIMIT_REACHED',
      failedAt: NOW,
      limitEndsAt: LIMIT_END,
    });
  });

  it.each([
    { status: 307, issueState: 'NOT_CREATED' },
    { status: 422, issueState: 'NOT_CREATED' },
    { status: 201, issueState: 'NOT_KNOWN' },
    { status: 502, issueState: 'NOT_KNOWN' },
    { status: undefined, issueState: 'NOT_KNOWN' },
  ])('is $issueState after a failure with the status $status', async ({ status, issueState }) => {
    const { gateway } = startCreation({
      create: async () => {
        throw new GitHubError({ code: 'ANSWER_NOT_READABLE', status });
      },
    });

    expect(await createIssue(gateway)).toMatchObject({ after: issueState });
  });

  it('is nothing in a repository that Docket does not read', async () => {
    const { gateway, createIssueClient } = startCreation();

    expect(
      await gateway.createIssue({ ...KEY, name: 'other' }, ISSUE_REQUEST, async (creation) =>
        creation.create(),
      ),
    ).toBeUndefined();
    expect(createIssueClient).not.toHaveBeenCalled();
  });
});

const NOTHING_KNOWN = { login: null, repositoryList: [] };

const LONG_MS = 60_000;

const LIMIT_FAILURE = new GitHubError({
  code: 'LIMIT_REACHED',
  status: 403,
  limitEndsAt: LIMIT_END,
});

type FetchAnswer = (options: { path: string; signal: AbortSignal }) => Promise<{ data: unknown }>;

const answerAtOnce: FetchAnswer = async ({ path }) => {
  if (path === '/user') {
    return { data: { login: 'owner' } };
  }

  return { data: path === '/repos/owner/demo' ? { archived: false } : [] };
};

/** As the client does it: a request that is ended has no answer. */
const answerNever: FetchAnswer = async ({ signal }) =>
  new Promise((_resolve, reject) => {
    signal.addEventListener('abort', () => {
      reject(new GitHubError({ code: 'GITHUB_NOT_ANSWERING' }));
    });
  });

const startConnection = ({
  fetchAnswer = answerAtOnce,
  limitEndsAt = null,
  maxWaitMs = LONG_MS,
}: { fetchAnswer?: FetchAnswer; limitEndsAt?: Date | null; maxWaitMs?: number } = {}) => {
  const failure = limitEndsAt && { code: 'LIMIT_REACHED', since: NOW, limitEndsAt };
  const client = { fetchAnswer: vi.fn(fetchAnswer) };
  // Any other method of the two would throw: nothing is stored.
  const gateway = new LiveGitHubGateway({
    client: client as unknown as GitHubClient,
    gitHubRepository: {} as unknown as GitHubRepository,
    repositoryListRepository: {
      findEntry: async () => undefined,
      findEntryList: async () => [{ id: 1, owner: 'owner', name: 'demo', failure }],
    } as unknown as RepositoryListRepository,
    moveMarks: vi.fn(),
    maxWaitMs,
  });

  return { gateway, fetchAnswer: client.fetchAnswer };
};

describe('the connection', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('has the login and the state of each repository, from GitHub every time', async () => {
    const { gateway, fetchAnswer } = startConnection();
    const expected = {
      login: 'owner',
      failureCode: null,
      repositoryList: [{ owner: 'owner', name: 'demo', reading: 'WORKS', writing: 'NOT_KNOWN' }],
    };

    expect(await gateway.fetchConnection()).toEqual(expected);

    const requestCount = fetchAnswer.mock.calls.length;

    expect(await gateway.fetchConnection()).toEqual(expected);
    expect(fetchAnswer).toHaveBeenCalledTimes(requestCount + requestCount);
  });

  it('sends nothing during the limit of a repository, and asks after it', async () => {
    const { gateway, fetchAnswer } = startConnection({ limitEndsAt: LIMIT_END });

    expect(await gateway.fetchConnection()).toEqual({
      ...NOTHING_KNOWN,
      failureCode: 'LIMIT_REACHED',
    });
    expect(fetchAnswer).not.toHaveBeenCalled();

    vi.setSystemTime(LIMIT_END);

    expect(await gateway.fetchConnection()).toMatchObject({ login: 'owner' });
  });

  it('keeps a limit that it meets for the next check and the next adding', async () => {
    const { gateway, fetchAnswer } = startConnection({
      fetchAnswer: async () => {
        throw LIMIT_FAILURE;
      },
    });
    const expected = { ...NOTHING_KNOWN, failureCode: 'LIMIT_REACHED' };

    expect(await gateway.fetchConnection()).toEqual(expected);
    expect(await gateway.fetchConnection()).toEqual(expected);
    expect(
      await gateway.addRepository({ owner: 'owner', name: 'other', mergedSince: NOW }),
    ).toMatchObject({ refusal: { gitHubFailureCode: 'LIMIT_REACHED' } });
    expect(fetchAnswer).toHaveBeenCalledOnce();
  });

  it('ends after the longest wait with what it knows', async () => {
    const { gateway } = startConnection({
      maxWaitMs: CHANGE_MS,
      fetchAnswer: async (options) =>
        options.path === '/user' ? answerAtOnce(options) : answerNever(options),
    });

    expect(await gateway.fetchConnection()).toEqual({
      login: 'owner',
      failureCode: null,
      repositoryList: [
        { owner: 'owner', name: 'demo', reading: 'NOT_KNOWN', writing: 'NOT_KNOWN' },
      ],
    });
  });

  it('is not known without the login after the longest wait', async () => {
    const { gateway } = startConnection({ maxWaitMs: CHANGE_MS, fetchAnswer: answerNever });

    expect(await gateway.fetchConnection()).toEqual({
      ...NOTHING_KNOWN,
      failureCode: 'GITHUB_NOT_ANSWERING',
    });
  });

  it('stops at the shutdown, and sends nothing after it', async () => {
    const { gateway, fetchAnswer } = startConnection({ fetchAnswer: answerNever });
    const connection = gateway.fetchConnection();
    await vi.waitFor(() => {
      expect(fetchAnswer).toHaveBeenCalledOnce();
    });
    await gateway.beforeApplicationShutdown();
    const expected = { ...NOTHING_KNOWN, failureCode: 'GITHUB_NOT_ANSWERING' };

    expect(await connection).toEqual(expected);
    expect(await gateway.fetchConnection()).toEqual(expected);
    expect(fetchAnswer).toHaveBeenCalledOnce();
  });
});
