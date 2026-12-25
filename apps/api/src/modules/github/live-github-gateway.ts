import type { BeforeApplicationShutdown } from '@nestjs/common';

import { Logger } from '@nestjs/common';
import { setTimeout as wait } from 'node:timers/promises';

import type { GitHubClient } from './github-client';
import type { GitHubGateway, MergedPullRequest, RepositoryMerges } from './github-gateway';
import type { GitHubRepository, StoredItem, StoredRepository } from './github.repository';

import { decodeAfkConfig } from './decode-afk-config';
import { GitHubError } from './github-error';
import { prepareMergedPullRequest } from './prepare-merged-pull-request';
import { RepositoryReader } from './repository-reader';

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

const checkIsReadingNeeded = ({ readAt, failure }: StoredRepository, now: Date): boolean => {
  const isFresh = readAt !== null && now.getTime() - readAt.getTime() <= FRESH_MS;
  const isPaused = failure !== null && failure.limitEndsAt !== null && failure.limitEndsAt > now;

  return !isFresh && !isPaused;
};

const waitAtMost = async (promise: Promise<void>, maxWaitMs: number): Promise<void> => {
  const timer = new AbortController();

  try {
    await Promise.race([promise, wait(maxWaitMs, undefined, { signal: timer.signal })]);
  } finally {
    timer.abort();
  }
};

const prepareStoredPullRequest = ({ mergedAt, answers }: StoredItem): MergedPullRequest =>
  prepareMergedPullRequest({
    pull: answers.pull,
    mergedAt: answers.pull.merged_at ?? mergedAt.toISOString(),
    fileList: answers.filePageList.flatMap(({ data }) => data),
    commentList: answers.commentPageList.flatMap(({ data }) => data),
  });

const prepareFailure = ({ failure }: StoredRepository): RepositoryMerges['failure'] =>
  failure && {
    code: failure.code,
    since: failure.since.toISOString(),
    limitEndsAt: failure.limitEndsAt?.toISOString() ?? null,
  };

const prepareMerges = (
  { owner, name }: RepositoryKey,
  stored: StoredRepository,
  mergedSince: Date,
): RepositoryMerges => {
  const { readAt, answers, itemList } = stored;
  const state = { repository: { owner, name }, failure: prepareFailure(stored) };

  if (readAt === null || answers === undefined) {
    return { ...state, readAt: null, humanLoginList: [], pullRequestList: [] };
  }

  return {
    ...state,
    readAt: readAt.toISOString(),
    humanLoginList: decodeAfkConfig(answers.config.data)?.humans ?? [],
    pullRequestList: itemList
      .filter(({ mergedAt }) => mergedAt >= mergedSince)
      .map(prepareStoredPullRequest),
  };
};

export class LiveGitHubGateway implements GitHubGateway, BeforeApplicationShutdown {
  private readonly logger = new Logger('GitHub');

  private readonly options: LiveGitHubGatewayOptions;

  private readonly refreshByRepository = new Map<string, Promise<void>>();

  private readonly shutdown = new AbortController();

  constructor(options: LiveGitHubGatewayOptions) {
    this.options = options;
  }

  getNow(): Date {
    return new Date();
  }

  async fetchMergedList(mergedSince: Date): Promise<RepositoryMerges[]> {
    const { repositoryList, gitHubRepository, maxWaitMs } = this.options;

    return Promise.all(
      repositoryList.map(async (repository) => {
        await waitAtMost(this.refresh(repository, mergedSince), maxWaitMs);

        return prepareMerges(
          repository,
          await gitHubRepository.findOrCreate(repository),
          mergedSince,
        );
      }),
    );
  }

  async beforeApplicationShutdown(): Promise<void> {
    this.shutdown.abort();
    await Promise.all(this.refreshByRepository.values());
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
}
