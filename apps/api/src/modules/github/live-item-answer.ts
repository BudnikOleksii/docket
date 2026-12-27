import type { CommentState } from '@docket/config/src/decision/comment-state';
import { COMMENT_STATE } from '@docket/config/src/decision/comment-state';
import type { LabelState } from '@docket/config/src/decision/label-state';
import { LABEL_STATE } from '@docket/config/src/decision/label-state';
import { REPOSITORY_FAILURE_CODE } from '@docket/config/src/repository/repository-failure-code';

import type { AnswerClient } from './answer-client';
import type { ChangeReaderOptions } from './change-reader';
import type { AnswerRequest, ItemAnswer } from './github-gateway';
import type { AfkConfig, Comment, Issue, OpenPull, SingleIssue } from './github-response.schema';
import type { StoredItem } from './github.repository';

import { addAnswer } from './add-answer';
import { ChangeReader, NEVER } from './change-reader';
import { checkIsRefusal } from './check-is-refusal';
import { getLabelState } from './get-label-state';
import { GitHubError } from './github-error';
import { singleIssueSchema } from './github-response.schema';
import { prepareStoredItems } from './prepare-stored-items';
import { prepareRepositoryRules } from './repository-rules';

type ItemHead = Awaited<ReturnType<ItemAnswer['readHead']>>;
type ItemReading = Awaited<ReturnType<ItemAnswer['read']>>;

interface LiveItemAnswerOptions extends ChangeReaderOptions {
  request: AnswerRequest;
}

interface FoundItem {
  config: AfkConfig;
  answerClient: AnswerClient;
  issue: Issue;
  /** Undefined for an issue. */
  openPull: OpenPull | undefined;
  startedAt: Date;
}

const OPEN_STATE = 'open';
const NOT_FOUND = 404;

export class LiveItemAnswer implements ItemAnswer {
  readonly repository: LiveItemAnswerOptions['repository'];

  commentState: CommentState = COMMENT_STATE.NotPosted;

  labelState: LabelState = LABEL_STATE.NotKnown;

  private readonly options: LiveItemAnswerOptions;

  private readonly reader: ChangeReader;

  private found: FoundItem | undefined = undefined;

  private item: StoredItem | undefined = undefined;

  private comment: Comment | undefined = undefined;

  constructor(options: LiveItemAnswerOptions) {
    this.options = options;
    this.repository = options.repository;
    this.reader = new ChangeReader(options);
  }

  async readHead(): Promise<ItemHead> {
    const startedAt = new Date();
    await this.reader.findStored();

    return this.reader.ask(async () => {
      const issue = await this.reader.fetchItem('issues', singleIssueSchema);

      // An issue that moved to another repository is answered with the one over there.
      return issue?.number === this.options.number ? this.keepIssue(issue, startedAt) : undefined;
    });
  }

  async read(): Promise<ItemReading> {
    const { config } = this.getFound();
    this.item = await this.reader.ask(async () => this.fetchParts());
    const { openIssueList, openPullRequestList } = prepareStoredItems(
      this.item === undefined ? [] : [this.item],
      NEVER,
    );
    const [item] = [...openPullRequestList, ...openIssueList];

    if (item === undefined) {
      throw new Error('An item that was read again has no reading');
    }

    this.labelState = getLabelState(item.labelNameList, config.labels.needsHuman);

    return { item, rules: prepareRepositoryRules(config) };
  }

  async postComment(): Promise<{ authorLogin: string | null }> {
    const { answerClient } = this.getFound();

    return this.reader.ask(async () => {
      try {
        this.comment = await answerClient.postComment();
        this.commentState = COMMENT_STATE.Posted;

        return { authorLogin: this.comment.user?.login ?? null };
      } catch (error) {
        if (!(error instanceof GitHubError) || !checkIsRefusal(error)) {
          this.commentState = COMMENT_STATE.NotKnown;
        }

        throw error;
      }
    });
  }

  async removeNeedsHuman(): Promise<void> {
    await this.reader.ask(async () => {
      this.labelState = await this.removeLabel();

      if (this.labelState === LABEL_STATE.Set) {
        throw new GitHubError({ code: REPOSITORY_FAILURE_CODE.AnswerNotReadable });
      }
    });
  }

  async store(): Promise<void> {
    if (this.item === undefined) {
      return;
    }

    const { config } = this.getFound();
    await this.reader.store({
      ...this.item,
      // A reading of the queue that began before the answer does not replace it.
      readAt: new Date(),
      answers: addAnswer(this.item.answers, {
        comment: this.comment,
        removedLabelName:
          this.labelState === LABEL_STATE.NotSet ? config.labels.needsHuman : undefined,
      }),
    });
  }

  private async keepIssue({ state, ...issue }: SingleIssue, startedAt: Date): Promise<ItemHead> {
    const isPullRequest = issue.pull_request !== undefined;
    const pull = isPullRequest ? await this.reader.fetchPull() : undefined;

    if (isPullRequest && pull === undefined) {
      return undefined;
    }

    const config = await this.reader.fetchConfig();
    this.labelState = getLabelState(
      issue.labels.map(({ name }) => name),
      config.labels.needsHuman,
    );
    const answerClient = this.createAnswerClient(config, isPullRequest);
    this.found = { config, answerClient, issue, openPull: pull, startedAt };

    return { isPullRequest, isOpen: (pull?.state ?? state) === OPEN_STATE };
  }

  private async fetchParts(): Promise<StoredItem | undefined> {
    const { config, issue, openPull, startedAt } = this.getFound();
    const storedItem = await this.reader.findStoredItem();
    const itemReader = this.reader.createItemReader({ config, startedAt, storedItem });
    // The queue has the comments of a story that has a pull request, and they must stay.
    const hasStoredComments =
      storedItem !== undefined &&
      'issue' in storedItem.answers &&
      storedItem.answers.commentPageList !== null;

    return openPull === undefined
      ? itemReader.fetchIssue(issue, hasStoredComments)
      : itemReader.fetchOpenPull(openPull);
  }

  private async removeLabel(): Promise<LabelState> {
    const { answerClient, config } = this.getFound();

    try {
      return getLabelState(await answerClient.removeLabel(), config.labels.needsHuman);
    } catch (error) {
      if (error instanceof GitHubError && error.status === NOT_FOUND) {
        return LABEL_STATE.NotSet;
      }

      if (!(error instanceof GitHubError) || !checkIsRefusal(error)) {
        this.labelState = LABEL_STATE.NotKnown;
      }

      throw error;
    }
  }

  private createAnswerClient(config: AfkConfig, isPullRequest: boolean): AnswerClient {
    const {
      client,
      number,
      request: { body, isResuming },
    } = this.options;

    return client.createAnswerClient({
      ...this.repository,
      number,
      body,
      labelName: isResuming && !isPullRequest ? config.labels.needsHuman : null,
    });
  }

  private getFound(): FoundItem {
    if (this.found === undefined) {
      throw new Error('The item was not read yet');
    }

    return this.found;
  }
}
