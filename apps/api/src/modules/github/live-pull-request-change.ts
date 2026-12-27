import type { LabelState } from '@docket/config/src/decision/label-state';
import { LABEL_STATE } from '@docket/config/src/decision/label-state';

import type { ChangeReaderOptions } from './change-reader';
import type { OpenPullRequest, PullRequestChange } from './github-gateway';
import type { AfkConfig, OpenPull, SinglePull } from './github-response.schema';
import type { StoredItem } from './github.repository';
import type { LabelClient } from './label-client';

import { ChangeReader, NEVER } from './change-reader';
import { checkIsRefusal } from './check-is-refusal';
import { getLabelState } from './get-label-state';
import { GitHubError } from './github-error';
import { prepareStoredItems } from './prepare-stored-items';
import { prepareRepositoryRules } from './repository-rules';

type PullRequestHead = Awaited<ReturnType<PullRequestChange['readHead']>>;
type PullRequestReading = Awaited<ReturnType<PullRequestChange['read']>>;

interface Rules {
  config: AfkConfig;
  labelClient: LabelClient;
}

interface FoundPull extends Rules {
  openPull: OpenPull;
  startedAt: Date;
}

const OPEN_STATE = 'open';
const NOT_FOUND = 404;

export class LivePullRequestChange implements PullRequestChange {
  readonly repository: ChangeReaderOptions['repository'];

  headSha: string | null = null;

  labelState: LabelState = LABEL_STATE.NotKnown;

  private readonly options: ChangeReaderOptions;

  private readonly reader: ChangeReader;

  private found: FoundPull | undefined = undefined;

  private item: StoredItem | undefined = undefined;

  constructor(options: ChangeReaderOptions) {
    this.options = options;
    this.repository = options.repository;
    this.reader = new ChangeReader(options);
  }

  async readHead(): Promise<PullRequestHead> {
    const startedAt = new Date();
    await this.reader.findStored();

    return this.reader.ask(async () => {
      const pull = await this.reader.fetchPull();

      return pull === undefined ? undefined : this.keepPull(pull, startedAt);
    });
  }

  async read(): Promise<PullRequestReading> {
    const { config, openPull, startedAt } = this.getFound();
    const itemReader = this.reader.createItemReader({
      config,
      startedAt,
      storedItem: this.item ?? (await this.reader.findStoredItem()),
    });
    this.item = await this.reader.ask(async () => itemReader.fetchOpenPull(openPull));
    const pullRequest = this.getPullRequest();
    this.headSha = pullRequest.headSha;
    this.labelState = getLabelState(pullRequest.labelNameList, config.labels.approved);

    return { pullRequest, rules: prepareRepositoryRules(config) };
  }

  async removeApproved(): Promise<void> {
    const { labelClient } = this.getFound();

    await this.reader.ask(async () => {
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

    await this.reader.ask(async () => this.write(async () => labelClient.add()));
  }

  async store(): Promise<void> {
    if (this.item !== undefined) {
      await this.reader.store(this.item);
    }
  }

  private async keepPull(
    { state, ...openPull }: SinglePull,
    startedAt: Date,
  ): Promise<PullRequestHead> {
    const { sha: headSha } = openPull.head;
    this.headSha = headSha;
    const rules = this.found ?? (await this.fetchRules());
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

  private getFound(): FoundPull {
    if (this.found === undefined) {
      throw new Error('The head of the pull request was not read yet');
    }

    return this.found;
  }

  private async fetchRules(): Promise<Rules> {
    const { client, number } = this.options;
    const config = await this.reader.fetchConfig();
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
}
