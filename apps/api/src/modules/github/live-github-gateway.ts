import type { BeforeApplicationShutdown } from '@nestjs/common';

import { Logger } from '@nestjs/common';
import { setTimeout as wait } from 'node:timers/promises';

import { REPOSITORY_FAILURE_CODE } from '@docket/config/src/repository/repository-failure-code';
import type { RepositoryName } from '@docket/config/src/repository/repository-name';
import { REPOSITORY_REFUSAL_CODE } from '@docket/config/src/repository/repository-refusal-code';

import type { ChangeReaderOptions } from './change-reader';
import type { GitHubClient } from './github-client';
import type {
  AnswerRequest,
  CheckedRepository,
  Connection,
  FetchRepositoryOptions,
  GitHubGateway,
  IssueCreation,
  IssueRequest,
  ItemAnswer,
  ItemKey,
  PullRequestChange,
  RepositoryAddition,
  RepositoryItems,
} from './github-gateway';
import type { GitHubRepository, RepositoryEntry, StoredRepository } from './github.repository';
import type { MoveMarks } from './repository-identity';
import type { RepositoryListRepository } from './repository-list.repository';

import { checkIsLimited } from './check-is-limited';
import { checkIsPaused } from './check-is-paused';
import { ConnectionReader } from './connection-reader';
import { decodeAfkConfig } from './decode-afk-config';
import { GitHubError } from './github-error';
import { LimitMemory } from './limit-memory';
import { LiveIssueCreation } from './live-issue-creation';
import { LiveItemAnswer } from './live-item-answer';
import { LivePullRequestChange } from './live-pull-request-change';
import { prepareStoredItems } from './prepare-stored-items';
import { RepositoryAdder } from './repository-adder';
import { RepositoryIdentity } from './repository-identity';
import { RepositoryReader } from './repository-reader';
import { NO_RULES, prepareRepositoryRules } from './repository-rules';
import { TaskQueue } from './task-queue';

interface LiveGitHubGatewayOptions {
  client: GitHubClient;
  gitHubRepository: GitHubRepository;
  repositoryListRepository: RepositoryListRepository;
  /** The gateway knows nothing about marks but that they are kept by name. */
  moveMarks: MoveMarks;
  maxWaitMs: number;
}

interface ReadingStart {
  stored: StoredRepository;
  startedAt: Date;
}

const FRESH_MS = 60_000;
const ADDING = 'adding';

const checkIsReadingNeeded = (stored: StoredRepository, now: Date): boolean => {
  const { readAt } = stored;
  const isFresh = readAt !== null && now.getTime() - readAt.getTime() <= FRESH_MS;

  return !isFresh && !checkIsPaused(stored, now);
};

const waitAtMost = async (promise: Promise<unknown>, maxWaitMs: number): Promise<void> => {
  const timer = new AbortController();

  try {
    await Promise.race([promise, wait(maxWaitMs, undefined, { signal: timer.signal })]);
  } finally {
    timer.abort();
  }
};

const prepareFailure = ({ failure }: RepositoryEntry): RepositoryItems['failure'] =>
  failure && {
    code: failure.code,
    since: failure.since.toISOString(),
    limitEndsAt: failure.limitEndsAt?.toISOString() ?? null,
  };

const prepareCheckedRepository = (entry: RepositoryEntry): CheckedRepository => ({
  owner: entry.owner,
  name: entry.name,
  readAt: entry.readAt?.toISOString() ?? null,
  failure: prepareFailure(entry),
});

const prepareRepositoryItems = (stored: StoredRepository, mergedSince: Date): RepositoryItems => {
  const { owner, name, readAt, answers, itemList } = stored;
  const state = { repository: { owner, name }, failure: prepareFailure(stored) };
  const config = answers === undefined ? undefined : decodeAfkConfig(answers.config.data);

  return readAt === null || config === undefined
    ? { ...state, ...NO_RULES, ...prepareStoredItems([], mergedSince), readAt: null }
    : {
        ...state,
        ...prepareRepositoryRules(config),
        ...prepareStoredItems(itemList, mergedSince),
        readAt: readAt.toISOString(),
      };
};

export class LiveGitHubGateway implements GitHubGateway, BeforeApplicationShutdown {
  readonly isRecorded = false;

  private readonly logger = new Logger('GitHub');

  private readonly options: LiveGitHubGatewayOptions;

  /** By the row and when it was listed: what was added again does not wait for an old reading. */
  private readonly refreshByEntry = new Map<string, Promise<void>>();

  private readonly changeQueue = new TaskQueue();

  private readonly addingQueue = new TaskQueue();

  private readonly shutdown = new AbortController();

  private readonly limitMemory = new LimitMemory();

  private readonly identity: RepositoryIdentity;

  private readonly adder: RepositoryAdder;

  constructor(options: LiveGitHubGatewayOptions) {
    const { client, repositoryListRepository, moveMarks } = options;
    const { limitMemory } = this;
    const { signal } = this.shutdown;
    this.options = options;
    this.identity = new RepositoryIdentity({ client, repositoryListRepository, moveMarks, signal });
    this.adder = new RepositoryAdder({
      client,
      repositoryListRepository,
      identity: this.identity,
      limitMemory,
      signal,
    });
  }

  getNow(): Date {
    return new Date();
  }

  async fetchRepositoryList(mergedSince: Date): Promise<RepositoryItems[]> {
    const { gitHubRepository, repositoryListRepository, maxWaitMs } = this.options;
    const entryList = await repositoryListRepository.findEntryList();
    await waitAtMost(
      Promise.all(entryList.map(async (entry) => this.refresh(entry, mergedSince))),
      maxWaitMs,
    );
    // One look at the list after all readings: any of them can find that two entries are the same.
    const storedList = await gitHubRepository.findListed();

    return storedList.map((stored) => prepareRepositoryItems(stored, mergedSince));
  }

  async fetchRepository({
    mergedSince,
    ...key
  }: FetchRepositoryOptions): Promise<RepositoryItems | undefined> {
    const { repositoryListRepository, maxWaitMs } = this.options;
    const entry = await repositoryListRepository.findEntry(key);

    if (entry === undefined) {
      return undefined;
    }

    await waitAtMost(this.refresh(entry, mergedSince), maxWaitMs);

    return this.findStoredRepository({ ...key, mergedSince });
  }

  async findStoredRepository({
    mergedSince,
    ...key
  }: FetchRepositoryOptions): Promise<RepositoryItems | undefined> {
    const stored = await this.options.gitHubRepository.findListedByName(key);

    return stored && prepareRepositoryItems(stored, mergedSince);
  }

  async findCheckedList(): Promise<CheckedRepository[]> {
    const entryList = await this.options.repositoryListRepository.findEntryList();

    return entryList.map((entry) => prepareCheckedRepository(entry));
  }

  /** An answer also after a failure: that is the state it was asked for. */
  async fetchConnection(): Promise<Connection> {
    try {
      return { ...(await this.readConnection()), failureCode: null };
    } catch (error) {
      if (!(error instanceof GitHubError)) {
        throw error;
      }

      return { login: null, failureCode: error.code, repositoryList: [] };
    }
  }

  /** One after the other, so two requests for the same repository cannot both add it. */
  async addRepository(options: FetchRepositoryOptions): Promise<RepositoryAddition> {
    return this.addingQueue.run(ADDING, async () => {
      try {
        return await this.adder.add(options);
      } catch (error) {
        if (!(error instanceof GitHubError)) {
          throw error;
        }

        this.keepFailure(`${options.owner}/${options.name}`, error);

        return {
          refusal: {
            code: REPOSITORY_REFUSAL_CODE.GitHubFailed,
            repository: null,
            gitHubFailureCode: error.code,
          },
        };
      }
    });
  }

  async removeRepository(repository: RepositoryName): Promise<undefined> {
    await this.identity.remove(repository);
  }

  async changePullRequest<T>(
    key: ItemKey,
    change: (pullRequest: PullRequestChange) => Promise<T>,
  ): Promise<T | undefined> {
    return this.runChange(key, async (options) => change(new LivePullRequestChange(options)));
  }

  async answerItem<T>(
    key: ItemKey,
    request: AnswerRequest,
    answer: (item: ItemAnswer) => Promise<T>,
  ): Promise<T | undefined> {
    return this.runChange(key, async (options) =>
      answer(new LiveItemAnswer({ ...options, request })),
    );
  }

  async createIssue<T>(
    key: ItemKey,
    request: IssueRequest,
    create: (creation: IssueCreation) => Promise<T>,
  ): Promise<T | undefined> {
    return this.runChange(key, async (options) =>
      create(new LiveIssueCreation({ ...options, request })),
    );
  }

  async beforeApplicationShutdown(): Promise<void> {
    this.shutdown.abort();
    await Promise.all([
      ...this.refreshByEntry.values(),
      this.changeQueue.waitForAll(),
      this.addingQueue.waitForAll(),
    ]);
  }

  private async readConnection(): Promise<Omit<Connection, 'failureCode'>> {
    const { client, repositoryListRepository, maxWaitMs } = this.options;
    const entryList = await repositoryListRepository.findEntryList();

    if (checkIsLimited({ limitMemory: this.limitMemory, entryList, now: this.getNow() })) {
      throw new GitHubError({ code: REPOSITORY_FAILURE_CODE.LimitReached });
    }

    const reader = new ConnectionReader({
      client,
      repositoryList: entryList,
      signal: AbortSignal.any([this.shutdown.signal, AbortSignal.timeout(maxWaitMs)]),
      onFailure: (label, failure) => {
        this.keepFailure(label, failure);
      },
    });

    return reader.read();
  }

  /**
   * Approvals, answers and new issues of one item share its place in the queue. Nothing may wait
   * before the change has it: the order of the requests is the order of the changes.
   */
  private async runChange<T>(
    { number, ...key }: ItemKey,
    change: (options: ChangeReaderOptions) => Promise<T>,
  ): Promise<T | undefined> {
    const place = `${key.owner}/${key.name}#${number}`.toLowerCase();

    return this.changeQueue.run(place, async () => {
      const { client, gitHubRepository, repositoryListRepository } = this.options;
      const entry = await repositoryListRepository.findEntry(key);

      if (entry === undefined) {
        return undefined;
      }

      const { id: repositoryId, owner, name } = entry;
      const label = `${owner}/${name}#${number}`;

      return change({
        client,
        gitHubRepository,
        repository: { owner, name },
        repositoryId,
        number,
        onFailure: async (failure) => this.keepFailureOfChange(label, failure, repositoryId),
      });
    });
  }

  /** Requests at the same time get the same promise, so they cause one reading. It never rejects. */
  private async refresh(entry: RepositoryEntry, mergedSince: Date): Promise<void> {
    const { id, owner, name, listedAt } = entry;
    const key = `${id}/${listedAt?.getTime()}`;
    const running = this.refreshByEntry.get(key);

    if (running !== undefined) {
      return running;
    }

    const refresh = this.refreshWhenNeeded(id, mergedSince)
      .catch(() => {
        this.logger.error(`${owner}/${name}: the stored data cannot be read or written`);
      })
      .finally(() => this.refreshByEntry.delete(key));
    this.refreshByEntry.set(key, refresh);

    return refresh;
  }

  private async refreshWhenNeeded(repositoryId: number, mergedSince: Date): Promise<void> {
    const startedAt = this.getNow();
    const stored = await this.options.gitHubRepository.findById(repositoryId);

    if (
      this.shutdown.signal.aborted ||
      stored.listedAt === null ||
      !checkIsReadingNeeded(stored, startedAt)
    ) {
      return;
    }

    try {
      if (stored.gitHubId !== null || (await this.identify(stored))) {
        await this.read({ stored, startedAt }, mergedSince);
      }
    } catch (error) {
      if (!(error instanceof GitHubError)) {
        throw error;
      }

      await this.saveFailure({ stored, startedAt }, error);
    }
  }

  /** Says whether it is still in the list: it may be another entry under an old name. */
  private async identify(stored: StoredRepository): Promise<boolean> {
    return this.identity.keep(stored, await this.identity.fetch(stored));
  }

  private async read({ stored, startedAt }: ReadingStart, mergedSince: Date): Promise<void> {
    const { client, gitHubRepository } = this.options;
    const { signal } = this.shutdown;
    const reader = new RepositoryReader({
      client,
      repository: { owner: stored.owner, name: stored.name },
      stored,
      mergedSince,
      startedAt,
      signal,
    });

    await gitHubRepository.saveReading({
      ...(await reader.read()),
      repositoryId: stored.id,
      readAt: startedAt,
    });
  }

  private async saveFailure(
    { stored: { id: repositoryId, owner, name }, startedAt }: ReadingStart,
    failure: GitHubError,
  ): Promise<void> {
    if (this.shutdown.signal.aborted) {
      return;
    }

    this.keepFailure(`${owner}/${name}`, failure);
    await this.options.gitHubRepository.saveFailure({
      repositoryId,
      code: failure.code,
      failedAt: startedAt,
      limitEndsAt: failure.limitEndsAt ?? null,
    });
  }

  /** No failure of GitHub has a text of GitHub, because that may repeat the token. */
  private keepFailure(label: string, failure: GitHubError): void {
    const { code, status } = failure;
    this.limitMemory.keep(failure);
    this.logger.warn(`${label}: ${code}, HTTP status ${status ?? 'none'}`);
  }

  /** Only a limit is about the whole repository: the queue must not ask before its end either. */
  private async keepFailureOfChange(
    label: string,
    failure: GitHubError,
    repositoryId: number,
  ): Promise<void> {
    const { code, limitEndsAt } = failure;
    this.keepFailure(label, failure);

    if (limitEndsAt === undefined) {
      return;
    }

    try {
      await this.options.gitHubRepository.saveFailure({
        repositoryId,
        code,
        failedAt: this.getNow(),
        limitEndsAt,
      });
    } catch {
      this.logger.error(`${label}: the limit of requests cannot be stored`);
    }
  }
}
