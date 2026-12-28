import type { BeforeApplicationShutdown } from '@nestjs/common';

import { Logger } from '@nestjs/common';
import { setTimeout as wait } from 'node:timers/promises';

import type { ChangeReaderOptions } from './change-reader';
import type { GitHubClient } from './github-client';
import type {
  AnswerRequest,
  FetchRepositoryOptions,
  GitHubGateway,
  IssueCreation,
  IssueRequest,
  ItemAnswer,
  ItemKey,
  PullRequestChange,
  RepositoryItems,
} from './github-gateway';
import type { GitHubRepository, StoredRepository } from './github.repository';

import { checkIsPaused } from './check-is-paused';
import { checkIsSameRepository } from './check-is-same-repository';
import { decodeAfkConfig } from './decode-afk-config';
import { GitHubError } from './github-error';
import { LiveIssueCreation } from './live-issue-creation';
import { LiveItemAnswer } from './live-item-answer';
import { LivePullRequestChange } from './live-pull-request-change';
import { prepareStoredItems } from './prepare-stored-items';
import { RepositoryReader } from './repository-reader';
import { NO_RULES, prepareRepositoryRules } from './repository-rules';
import { TaskQueue } from './task-queue';

interface RepositoryKey {
  owner: string;
  name: string;
}

interface LiveGitHubGatewayOptions {
  client: GitHubClient;
  gitHubRepository: GitHubRepository;
  repositoryList: readonly RepositoryKey[];
  maxWaitMs: number;
}

interface ReadingStart {
  repository: RepositoryKey;
  stored: StoredRepository;
  startedAt: Date;
}

const FRESH_MS = 60_000;

const checkIsReadingNeeded = (stored: StoredRepository, now: Date): boolean => {
  const { readAt } = stored;
  const isFresh = readAt !== null && now.getTime() - readAt.getTime() <= FRESH_MS;

  return !isFresh && !checkIsPaused(stored, now);
};

const waitAtMost = async (promise: Promise<void>, maxWaitMs: number): Promise<void> => {
  const timer = new AbortController();

  try {
    await Promise.race([promise, wait(maxWaitMs, undefined, { signal: timer.signal })]);
  } finally {
    timer.abort();
  }
};

const prepareFailure = ({ failure }: StoredRepository): RepositoryItems['failure'] =>
  failure && {
    code: failure.code,
    since: failure.since.toISOString(),
    limitEndsAt: failure.limitEndsAt?.toISOString() ?? null,
  };

const prepareRepositoryItems = (
  { owner, name }: RepositoryKey,
  stored: StoredRepository,
  mergedSince: Date,
): RepositoryItems => {
  const { readAt, answers, itemList } = stored;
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
  private readonly logger = new Logger('GitHub');

  private readonly options: LiveGitHubGatewayOptions;

  private readonly refreshByRepository = new Map<string, Promise<void>>();

  private readonly changeQueue = new TaskQueue();

  private readonly shutdown = new AbortController();

  constructor(options: LiveGitHubGatewayOptions) {
    this.options = options;
  }

  getNow(): Date {
    return new Date();
  }

  async fetchRepositoryList(mergedSince: Date): Promise<RepositoryItems[]> {
    return Promise.all(
      this.options.repositoryList.map(async (repository) =>
        this.fetchItems(repository, mergedSince),
      ),
    );
  }

  async fetchRepository({
    mergedSince,
    ...key
  }: FetchRepositoryOptions): Promise<RepositoryItems | undefined> {
    const repository = this.findRepository(key);

    return repository === undefined ? undefined : this.fetchItems(repository, mergedSince);
  }

  async findStoredRepository({
    mergedSince,
    ...key
  }: FetchRepositoryOptions): Promise<RepositoryItems | undefined> {
    const repository = this.findRepository(key);

    return repository === undefined ? undefined : this.findStoredItems(repository, mergedSince);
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
    await Promise.all([...this.refreshByRepository.values(), this.changeQueue.waitForAll()]);
  }

  /** Approvals, answers and new issues of one item share its place in the queue. */
  private async runChange<T>(
    { number, ...key }: ItemKey,
    change: (options: ChangeReaderOptions) => Promise<T>,
  ): Promise<T | undefined> {
    const repository = this.findRepository(key);

    if (repository === undefined) {
      return undefined;
    }

    const { client, gitHubRepository } = this.options;
    const label = `${repository.owner}/${repository.name}#${number}`;

    return this.changeQueue.run(label, async () =>
      change({
        client,
        gitHubRepository,
        repository,
        number,
        onFailure: async (failure, repositoryId) =>
          this.keepFailureOfChange(label, failure, repositoryId),
      }),
    );
  }

  private findRepository(key: RepositoryKey): RepositoryKey | undefined {
    return this.options.repositoryList.find((entry) => checkIsSameRepository(entry, key));
  }

  private async fetchItems(repository: RepositoryKey, mergedSince: Date): Promise<RepositoryItems> {
    await waitAtMost(this.refresh(repository, mergedSince), this.options.maxWaitMs);

    return this.findStoredItems(repository, mergedSince);
  }

  private async findStoredItems(
    repository: RepositoryKey,
    mergedSince: Date,
  ): Promise<RepositoryItems> {
    return prepareRepositoryItems(
      repository,
      await this.options.gitHubRepository.findOrCreate(repository),
      mergedSince,
    );
  }

  /** Requests at the same time get the same promise, so they cause one reading. It never rejects. */
  private async refresh(repository: RepositoryKey, mergedSince: Date): Promise<void> {
    const key = `${repository.owner}/${repository.name}`;
    const running = this.refreshByRepository.get(key);

    if (running !== undefined) {
      return running;
    }

    const refresh = this.refreshWhenNeeded(repository, mergedSince)
      .catch(() => {
        this.logger.error(`${key}: the stored data cannot be read or written`);
      })
      .finally(() => this.refreshByRepository.delete(key));
    this.refreshByRepository.set(key, refresh);

    return refresh;
  }

  private async refreshWhenNeeded(repository: RepositoryKey, mergedSince: Date): Promise<void> {
    const startedAt = this.getNow();
    const stored = await this.options.gitHubRepository.findOrCreate(repository);

    if (this.shutdown.signal.aborted || !checkIsReadingNeeded(stored, startedAt)) {
      return;
    }

    try {
      await this.read({ repository, stored, startedAt }, mergedSince);
    } catch (error) {
      if (!(error instanceof GitHubError)) {
        throw error;
      }

      await this.saveFailure({ repository, stored, startedAt }, error);
    }
  }

  private async read(
    { repository, stored, startedAt }: ReadingStart,
    mergedSince: Date,
  ): Promise<void> {
    const { client, gitHubRepository } = this.options;
    const { signal } = this.shutdown;
    const reader = new RepositoryReader({
      client,
      repository,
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
    { repository: { owner, name }, stored, startedAt }: ReadingStart,
    { code, status, limitEndsAt }: GitHubError,
  ): Promise<void> {
    if (this.shutdown.signal.aborted) {
      return;
    }

    this.logger.warn(`${owner}/${name}: ${code}, HTTP status ${status ?? 'none'}`);
    await this.options.gitHubRepository.saveFailure({
      repositoryId: stored.id,
      code,
      failedAt: startedAt,
      limitEndsAt: limitEndsAt ?? null,
    });
  }

  /** Only a limit is about the whole repository: the queue must not ask before its end either. */
  private async keepFailureOfChange(
    label: string,
    { code, status, limitEndsAt }: GitHubError,
    repositoryId: number,
  ): Promise<void> {
    this.logger.warn(`${label}: ${code}, HTTP status ${status ?? 'none'}`);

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
