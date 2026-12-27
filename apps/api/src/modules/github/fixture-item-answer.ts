import type { CommentState } from '@docket/config/src/decision/comment-state';
import { COMMENT_STATE } from '@docket/config/src/decision/comment-state';
import type { LabelState } from '@docket/config/src/decision/label-state';
import { LABEL_STATE } from '@docket/config/src/decision/label-state';

import type { ItemAnswer, OpenIssue, RepositoryItems } from './github-gateway';

import { getLabelState } from './get-label-state';

type ItemHead = Awaited<ReturnType<ItemAnswer['readHead']>>;
type ItemReading = Awaited<ReturnType<ItemAnswer['read']>>;

interface RecordedItem {
  isPullRequest: boolean;
  isOpen: boolean;
  labelNameList: string[];
}

interface FixtureItemAnswerOptions {
  repository: ItemAnswer['repository'];
  number: number;
  body: string | null;
  now: Date;
  /** Everything that is recorded, with what was changed since the start. */
  readItems: () => Promise<RepositoryItems>;
  /** Open or closed, as it was recorded. */
  readRecordedItem: () => Promise<RecordedItem | undefined>;
  saveChange: (change: Partial<Pick<OpenIssue, 'commentList' | 'labelNameList'>>) => void;
}

/** The two writes in memory. No step fails. */
export class FixtureItemAnswer implements ItemAnswer {
  readonly repository: ItemAnswer['repository'];

  commentState: CommentState = COMMENT_STATE.NotPosted;

  labelState: LabelState = LABEL_STATE.NotKnown;

  private readonly options: FixtureItemAnswerOptions;

  constructor(options: FixtureItemAnswerOptions) {
    this.options = options;
    this.repository = options.repository;
  }

  async readHead(): Promise<ItemHead> {
    const recorded = await this.options.readRecordedItem();

    if (recorded === undefined) {
      return undefined;
    }

    const items = await this.options.readItems();
    const { labelNameList } = this.findItem(items) ?? recorded;
    this.labelState = getLabelState(labelNameList, items.labelNames.needsHuman);

    return { isPullRequest: recorded.isPullRequest, isOpen: recorded.isOpen };
  }

  async read(): Promise<ItemReading> {
    const items = await this.options.readItems();
    const item = this.findItem(items);

    if (item === undefined) {
      throw new Error('Only an open item can be read');
    }

    return { item, rules: items };
  }

  async postComment(): Promise<{ authorLogin: string | null }> {
    const {
      item: { commentList },
      rules,
    } = await this.read();
    const authorLogin = rules.humanLoginList[0] ?? null;
    const comment = {
      id: Math.max(0, ...commentList.map(({ id }) => id)) + 1,
      authorLogin,
      createdAt: this.options.now.toISOString(),
      body: this.options.body ?? '',
    };
    this.options.saveChange({ commentList: [...commentList, comment] });
    this.commentState = COMMENT_STATE.Posted;

    return { authorLogin };
  }

  async removeNeedsHuman(): Promise<void> {
    const { item, rules } = await this.read();
    const { needsHuman } = rules.labelNames;
    this.options.saveChange({
      labelNameList: item.labelNameList.filter((name) => name !== needsHuman),
    });
    this.labelState = LABEL_STATE.NotSet;
  }

  /** The memory has it already. */
  async store(): Promise<void> {
    await Promise.resolve();
  }

  private findItem({ openIssueList, openPullRequestList }: RepositoryItems): OpenIssue | undefined {
    return [...openPullRequestList, ...openIssueList].find(
      ({ number }) => number === this.options.number,
    );
  }
}
