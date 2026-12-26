import type { LabelState } from '@docket/config/src/decision/label-state';
import { LABEL_STATE } from '@docket/config/src/decision/label-state';
import { REPOSITORY_FAILURE_CODE } from '@docket/config/src/repository/repository-failure-code';

import type { GitHubClient } from './github-client';
import type { OpenPullRequest, PullRequestChange } from './github-gateway';
import type { AfkConfig, OpenPull, SinglePull } from './github-response.schema';
import type { GitHubRepository, StoredItem, StoredRepository } from './github.repository';
import type { LabelClient } from './label-client';

import { checkIsPaused } from './check-is-paused';
import { fetchConfig } from './config-reader';
import { getLabelState } from './get-label-state';
import { GitHubError } from './github-error';
import { singlePullSchema } from './github-response.schema';
import { ItemReader } from './item-reader';
import { PageReader } from './page-reader';
import { prepareStoredItems } from './prepare-stored-items';
import { prepareRepositoryRules } from './repository-rules';

type PullRequestHead = Awaited<ReturnType<PullRequestChange['readHead']>>;
type PullRequestReading = Awaited<ReturnType<PullRequestChange['read']>>;

interface LivePullRequestChangeOptions {
  client: GitHubClient;
  gitHubRepository: GitHubRepository;
  repository: { owner: string; name: string };
  number: number;
  /** Hears of every failure of GitHub before the caller does. It must not throw. */
  onFailure: (failure: GitHubError, repositoryId: number) => Promise<void>;
}

interface Rules {
  config: AfkConfig;
  labelClient: LabelClient;
}

interface FoundPull extends Rules {
  openPull: OpenPull;
  startedAt: Date;
}

const OPEN_STATE = 'open';
const REDIRECT = 300;
const NOT_FOUND = 404;
const SERVER_ERROR = 500;
// So every part of a stored item is asked for again, with its ETag.
const NEVER = new Date(0);

/** GitHub refused the write, so it changed nothing. After any other failure nobody knows. */
const checkIsRefusal = ({ status }: GitHubError): boolean =>
  status !== undefined && status >= REDIRECT && status < SERVER_ERROR;

export class LivePullRequestChange implements PullRequestChange {
  readonly repository: LivePullRequestChangeOptions['repository'];

  headSha: string | null = null;

  labelState: LabelState = LABEL_STATE.NotKnown;

  private readonly options: LivePullRequestChangeOptions;

  private readonly path: string;

  private readonly pageReader: PageReader;

  private stored: StoredRepository | undefined = undefined;

  private found: FoundPull | undefined = undefined;

  private item: StoredItem | undefined = undefined;

  constructor(options: LivePullRequestChangeOptions) {
    const { client, repository } = options;
    this.options = options;
    this.repository = repository;
    this.path = `/repos/${repository.owner}/${repository.name}`;
    // Nothing stops an approval in the middle: the shutdown waits for it.
    this.pageReader = new PageReader({ client, signal: new AbortController().signal });
  }

  async readHead(): Promise<PullRequestHead> {
    const startedAt = new Date();
    const stored = await this.findStored();

    return this.ask(async () => {
      const pull = await this.fetchPull();

      return pull === undefined ? undefined : this.keepPull(pull, startedAt, stored);
    });
  }

  async read(): Promise<PullRequestReading> {
    const { config, openPull, startedAt } = this.getFound();
    const itemReader = new ItemReader({
      pageReader: this.pageReader,
      path: this.path,
      storedItemList: await this.findStoredItemList(),
      startedAt,
      config,
    });
    this.item = await this.ask(async () => itemReader.fetchOpenPull(openPull));
    const pullRequest = this.getPullRequest();
    this.headSha = pullRequest.headSha;
    this.labelState = getLabelState(pullRequest.labelNameList, config.labels.approved);

    return { pullRequest, rules: prepareRepositoryRules(config) };
  }

  async removeApproved(): Promise<void> {
    const { labelClient } = this.getFound();

    await this.ask(async () => {
      try {
        await this.write(async () => labelClient.remove());
      } catch (error) {
        if (!(error instanceof GitHubError) || error.status !== NOT_FOUND) {
          throw error;
        }

        // After an addition without an answer the label may still arrive.
        if (this.labelState === LABEL_STATE.Set) {
          this.labelState = LABEL_STATE.NotSet;
        }
      }
    });
  }

  async addApproved(): Promise<void> {
    const { labelClient } = this.getFound();

    await this.ask(async () => this.write(async () => labelClient.add()));
  }

  async store(): Promise<void> {
    const { id } = await this.findStored();

    if (this.item !== undefined) {
      await this.options.gitHubRepository.saveItem(id, this.item);
    }
  }

  private async keepPull(
    { state, ...openPull }: SinglePull,
    startedAt: Date,
    stored: StoredRepository,
  ): Promise<PullRequestHead> {
    const { sha: headSha } = openPull.head;
    this.headSha = headSha;
    const rules = this.found ?? (await this.fetchRules(stored));
    this.found = { ...rules, openPull, startedAt };
    this.labelState = getLabelState(
      openPull.labels.map(({ name }) => name),
      rules.config.labels.approved,
    );

    return { headSha, isOpen: state === OPEN_STATE };
  }

  private getPullRequest(): OpenPullRequest {
    const [pullRequest] = prepareStoredItems(
      this.item === undefined ? [] : [this.item],
      NEVER,
    ).openPullRequestList;

    if (pullRequest === undefined) {
      throw new Error('A pull request that was read again has no reading');
    }

    return pullRequest;
  }

  private async findStoredItemList(): Promise<StoredItem[]> {
    const { itemList } = await this.findStored();
    const item = this.item ?? itemList.find(({ number }) => number === this.options.number);

    return item === undefined ? [] : [{ ...item, readAt: NEVER }];
  }

  private getFound(): FoundPull {
    if (this.found === undefined) {
      throw new Error('The head of the pull request was not read yet');
    }

    return this.found;
  }

  /** Once for a change. Throws during a limit, before anything is sent. */
  private async findStored(): Promise<StoredRepository> {
    if (this.stored === undefined) {
      const stored = await this.options.gitHubRepository.findOrCreate(this.repository);

      if (checkIsPaused(stored, new Date())) {
        throw new GitHubError({ code: REPOSITORY_FAILURE_CODE.LimitReached });
      }

      this.stored = stored;
    }

    return this.stored;
  }

  private async fetchPull(): Promise<SinglePull | undefined> {
    try {
      const { data } = await this.pageReader.fetchAnswer({
        path: `${this.path}/pulls/${this.options.number}`,
        schema: singlePullSchema,
        stored: undefined,
      });

      return data;
    } catch (error) {
      if (error instanceof GitHubError && error.status === NOT_FOUND) {
        return undefined;
      }

      throw error;
    }
  }

  private async fetchRules({ answers }: StoredRepository): Promise<Rules> {
    const { client, number } = this.options;
    const { config } = await fetchConfig({
      pageReader: this.pageReader,
      path: this.path,
      stored: answers?.config,
    });
    const labelName = config.labels.approved;

    return {
      config,
      labelClient: client.createLabelClient({ ...this.repository, number, labelName }),
    };
  }

  private async write(send: () => Promise<string[]>): Promise<void> {
    try {
      this.labelState = getLabelState(await send(), this.getFound().config.labels.approved);
    } catch (error) {
      if (!(error instanceof GitHubError) || !checkIsRefusal(error)) {
        this.labelState = LABEL_STATE.NotKnown;
      }

      throw error;
    }
  }

  private async ask<T>(request: () => Promise<T>): Promise<T> {
    try {
      return await request();
    } catch (error) {
      if (error instanceof GitHubError && this.stored !== undefined) {
        await this.options.onFailure(error, this.stored.id);
      }

      throw error;
    }
  }
}
