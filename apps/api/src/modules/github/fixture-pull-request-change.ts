import type { LabelState } from '@docket/config/src/decision/label-state';
import { LABEL_STATE } from '@docket/config/src/decision/label-state';

import type { OpenPullRequest, PullRequestChange, RepositoryItems } from './github-gateway';

import { getLabelState } from './get-label-state';

/** What an approval changes. */
export type ChangedLabels = Pick<OpenPullRequest, 'labelEventList' | 'labelNameList'>;

type PullRequestHead = Awaited<ReturnType<PullRequestChange['readHead']>>;
type PullRequestReading = Awaited<ReturnType<PullRequestChange['read']>>;

interface RecordedHead {
  headSha: string;
  isOpen: boolean;
  labelNameList: string[];
}

interface FixturePullRequestChangeOptions {
  repository: PullRequestChange['repository'];
  number: number;
  now: Date;
  /** Everything that is recorded, with the labels that were changed since the start. */
  readItems: () => Promise<RepositoryItems>;
  /** Of an open or a closed pull request, as it was recorded. */
  readRecordedHead: () => Promise<RecordedHead | undefined>;
  saveLabels: (labels: ChangedLabels) => void;
}

/** The two writes in memory. No step fails, and the head never moves. */
export class FixturePullRequestChange implements PullRequestChange {
  readonly repository: PullRequestChange['repository'];

  headSha: string | null = null;

  labelState: LabelState = LABEL_STATE.NotKnown;

  private readonly options: FixturePullRequestChangeOptions;

  constructor(options: FixturePullRequestChangeOptions) {
    this.options = options;
    this.repository = options.repository;
  }

  async readHead(): Promise<PullRequestHead> {
    const head = await this.options.readRecordedHead();

    if (head === undefined) {
      return undefined;
    }

    const { openPullRequestList, labelNames } = await this.options.readItems();
    const { headSha, isOpen } = head;
    const { labelNameList } =
      openPullRequestList.find(({ number }) => number === this.options.number) ?? head;
    this.headSha = headSha;
    this.labelState = getLabelState(labelNameList, labelNames.approved);

    return { headSha, isOpen };
  }

  async read(): Promise<PullRequestReading> {
    const { openPullRequestList, ...rules } = await this.options.readItems();
    const pullRequest = openPullRequestList.find(({ number }) => number === this.options.number);

    if (pullRequest === undefined) {
      throw new Error('Only an open pull request can be read');
    }

    return { pullRequest, rules };
  }

  async removeApproved(): Promise<void> {
    const { pullRequest, rules } = await this.read();
    const { approved } = rules.labelNames;
    this.options.saveLabels({
      labelEventList: pullRequest.labelEventList,
      labelNameList: pullRequest.labelNameList.filter((name) => name !== approved),
    });
    this.labelState = LABEL_STATE.NotSet;
  }

  async addApproved(): Promise<void> {
    const { pullRequest, rules } = await this.read();
    const { approved } = rules.labelNames;
    const event = {
      labelName: approved,
      actorLogin: rules.humanLoginList[0] ?? null,
      createdAt: this.options.now.toISOString(),
    };
    this.options.saveLabels({
      labelEventList: [...pullRequest.labelEventList, event],
      labelNameList: [...pullRequest.labelNameList, approved],
    });
    this.labelState = LABEL_STATE.Set;
  }

  /** The memory has it already. */
  async store(): Promise<void> {
    await Promise.resolve();
  }
}
