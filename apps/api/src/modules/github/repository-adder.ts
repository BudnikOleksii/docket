import { REPOSITORY_FAILURE_CODE } from '@docket/config/src/repository/repository-failure-code';
import type { RepositoryFailureCode } from '@docket/config/src/repository/repository-failure-code';
import type { RepositoryName } from '@docket/config/src/repository/repository-name';
import { REPOSITORY_REFUSAL_CODE } from '@docket/config/src/repository/repository-refusal-code';

import type { GitHubClient } from './github-client';
import type { FetchRepositoryOptions, RepositoryAddition } from './github-gateway';
import type { RepositoryEntry } from './github.repository';
import type { LimitMemory } from './limit-memory';
import type { GitHubIdentity, RepositoryIdentity } from './repository-identity';
import type { RepositoryListRepository } from './repository-list.repository';

import { checkIsPaused } from './check-is-paused';
import { GitHubError } from './github-error';
import { mapWithLimit } from './map-with-limit';
import { RepositoryReader } from './repository-reader';

interface RepositoryAdderOptions {
  client: GitHubClient;
  repositoryListRepository: RepositoryListRepository;
  identity: RepositoryIdentity;
  limitMemory: LimitMemory;
  signal: AbortSignal;
}

const REQUESTS_AT_A_TIME = 5;
const BAD_REQUEST = 400;
const SERVER_ERROR = 500;
const NOT_ABOUT_THE_REPOSITORY_SET: ReadonlySet<RepositoryFailureCode> = new Set([
  REPOSITORY_FAILURE_CODE.LimitReached,
  REPOSITORY_FAILURE_CODE.TokenRefused,
]);

/**
 * GitHub answered that it has nothing at this address, so it is no old name of a repository that it
 * does have. The status decides: `ANSWER_NOT_READABLE` is also the code of a body that is broken.
 */
const checkIsGone = ({ code, status }: GitHubError): boolean =>
  status !== undefined &&
  status >= BAD_REQUEST &&
  status < SERVER_ERROR &&
  !NOT_ABOUT_THE_REPOSITORY_SET.has(code);

const prepareAlreadyListed = ({ owner, name }: RepositoryName): RepositoryAddition => ({
  refusal: {
    code: REPOSITORY_REFUSAL_CODE.AlreadyListed,
    repository: { owner, name },
    gitHubFailureCode: null,
  },
});

/** Adds one repository after a complete reading. A failure of GitHub is thrown, and nothing is stored. */
export class RepositoryAdder {
  private readonly options: RepositoryAdderOptions;

  constructor(options: RepositoryAdderOptions) {
    this.options = options;
  }

  async add({ mergedSince, ...key }: FetchRepositoryOptions): Promise<RepositoryAddition> {
    const { repositoryListRepository, identity: repositoryIdentity } = this.options;
    const listedName = await repositoryListRepository.findEntry(key);

    if (listedName !== undefined) {
      return prepareAlreadyListed(listedName);
    }

    await this.checkMayAsk();
    const identity = await repositoryIdentity.fetch(key);
    await this.identifyStored();
    const listed = await repositoryIdentity.findListed(identity);

    return listed === undefined
      ? this.readAndAdd(identity, mergedSince)
      : prepareAlreadyListed(listed);
  }

  /** A limit belongs to the token, so the one of any repository counts. */
  private async checkMayAsk(): Promise<void> {
    const { repositoryListRepository, limitMemory } = this.options;
    const now = new Date();
    const entryList = await repositoryListRepository.findEntryList();

    if (limitMemory.checkIsLimited(now) || entryList.some((entry) => checkIsPaused(entry, now))) {
      throw new GitHubError({ code: REPOSITORY_FAILURE_CODE.LimitReached });
    }

    this.checkIsRunning();
  }

  private checkIsRunning(): void {
    if (this.options.signal.aborted) {
      throw new GitHubError({ code: REPOSITORY_FAILURE_CODE.GitHubNotAnswering });
    }
  }

  /** One of them can be the repository under an old name. */
  private async identifyStored(): Promise<void> {
    await mapWithLimit({
      inputList: await this.options.repositoryListRepository.findUnidentifiedList(),
      limit: REQUESTS_AT_A_TIME,
      convert: async (entry) => this.identify(entry),
    });
  }

  private async identify(entry: RepositoryEntry): Promise<void> {
    const { identity } = this.options;

    try {
      await identity.keep(entry, await identity.fetch(entry));
    } catch (error) {
      if (!(error instanceof GitHubError) || !checkIsGone(error)) {
        throw error;
      }
    }
  }

  private async readAndAdd(
    { gitHubId, owner, name }: GitHubIdentity,
    mergedSince: Date,
  ): Promise<RepositoryAddition> {
    const { client, identity, signal } = this.options;
    const startedAt = new Date();
    const reader = new RepositoryReader({
      client,
      repository: { owner, name },
      stored: { answers: undefined, itemList: [] },
      mergedSince,
      startedAt,
      signal,
    });
    const { answers, changedItemList } = await reader.read();
    this.checkIsRunning();
    const listed = await identity.add({
      gitHubId,
      owner,
      name,
      readAt: startedAt,
      answers,
      itemList: changedItemList,
    });

    return listed === undefined
      ? { repository: { owner, name, readAt: startedAt.toISOString(), failure: null } }
      : prepareAlreadyListed(listed);
  }
}
