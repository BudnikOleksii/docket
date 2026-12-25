import type { z } from 'zod';

import { isDeepStrictEqual } from 'node:util';

import type { AfkConfig, Issue, OpenPull, Pull } from './github-response.schema';
import type { StoredItem } from './github.repository';
import type { PageReader } from './page-reader';
import type { IssueAnswers, OpenPullAnswers, StoredAnswer } from './stored-answer.schema';

import { checkIsFromFork } from './check-is-from-fork';
import {
  activityListSchema,
  commentListSchema,
  eventListSchema,
  fileListSchema,
  openFileListSchema,
} from './github-response.schema';

interface ItemReaderOptions {
  pageReader: PageReader;
  path: string;
  storedItemList: readonly StoredItem[];
  startedAt: Date;
  config: AfkConfig;
}

interface ItemState {
  number: number;
  updatedAt: Date;
  headSha: string | null;
}

interface FetchFileListOptions<T> {
  number: number;
  schema: z.ZodType<T[]>;
  storedPageList: readonly StoredAnswer<T[]>[] | undefined;
}

interface FetchLabelPartsOptions {
  openPull: OpenPull;
  stored: OpenPullAnswers | undefined;
  /** What is stored, when it is still right. */
  kept: OpenPullAnswers | undefined;
}

type LabelKey = keyof AfkConfig['labels'];
type CommentPageList = OpenPullAnswers['commentPageList'];
type EventPageList = NonNullable<OpenPullAnswers['eventPageList']>;
type Activity = NonNullable<OpenPullAnswers['activity']>;

// GitHub gives at most 3000 files of a pull request.
const LAST_FILE_PAGE = 30;
const ACTIVITY_PAGE_SIZE = 100;
// `updated_at` has whole seconds, so a comment of the same second would be lost without a margin.
const SETTLED_AFTER_MS = 60_000;

/** Reads the parts of one item that may have changed or that are missing. */
export class ItemReader {
  private readonly options: ItemReaderOptions;

  private readonly storedItemByNumber: ReadonlyMap<number, StoredItem>;

  constructor(options: ItemReaderOptions) {
    this.options = options;
    this.storedItemByNumber = new Map(options.storedItemList.map((item) => [item.number, item]));
  }

  async fetchMergedPull(pull: Pull, mergedAt: Date): Promise<StoredItem | undefined> {
    const { number } = pull;
    const state = { number, updatedAt: new Date(pull.updated_at), headSha: pull.head.sha };
    const storedAnswers = this.storedItemByNumber.get(number)?.answers;

    if (storedAnswers !== undefined && 'pull' in storedAnswers && this.checkIsUnchanged(state)) {
      return undefined;
    }

    const storedParts =
      storedAnswers !== undefined && 'filePageList' in storedAnswers ? storedAnswers : undefined;
    const [filePageList, commentPageList] = await Promise.all([
      this.fetchFilePageList({
        number,
        schema: fileListSchema,
        storedPageList: storedParts?.filePageList,
      }),
      this.fetchCommentPageList(number, storedParts?.commentPageList),
    ]);

    return {
      ...state,
      mergedAt,
      readAt: this.options.startedAt,
      answers: { pull, filePageList, commentPageList },
    };
  }

  async fetchOpenPull(openPull: OpenPull): Promise<StoredItem | undefined> {
    const { number, head } = openPull;
    const state = { number, updatedAt: new Date(openPull.updated_at), headSha: head.sha };
    const storedAnswers = this.storedItemByNumber.get(number)?.answers;
    const stored =
      storedAnswers !== undefined && 'openPull' in storedAnswers ? storedAnswers : undefined;
    const kept = this.checkIsUnchanged(state) ? stored : undefined;
    const [filePageList, commentPageList] = await Promise.all([
      kept?.filePageList ??
        this.fetchFilePageList({
          number,
          schema: openFileListSchema,
          storedPageList: stored?.filePageList,
        }),
      kept?.commentPageList ?? this.fetchCommentPageList(number, stored?.commentPageList),
    ]);
    const labelParts = await this.fetchLabelParts({ openPull, stored, kept });
    const answers = { openPull, filePageList, commentPageList, ...labelParts };

    return isDeepStrictEqual(answers, kept) ? undefined : this.prepareOpenItem(state, answers);
  }

  /** The comments of a story are needed for its pull request too, whatever its labels are. */
  async fetchIssue(issue: Issue, hasPullRequest: boolean): Promise<StoredItem | undefined> {
    const { number, labels } = issue;
    const state = { number, updatedAt: new Date(issue.updated_at), headSha: null };
    const storedAnswers = this.storedItemByNumber.get(number)?.answers;
    const stored =
      storedAnswers !== undefined && 'issue' in storedAnswers ? storedAnswers : undefined;
    const kept = this.checkIsUnchanged(state) ? stored : undefined;
    const hasLabel = this.checkHasLabel(labels, ['needsHuman', 'needsInput']);
    const [commentPageList, eventPageList] = await Promise.all([
      kept?.commentPageList ??
        (hasLabel || hasPullRequest
          ? this.fetchCommentPageList(number, stored?.commentPageList)
          : null),
      kept?.eventPageList ??
        (hasLabel ? this.fetchEventPageList(number, stored?.eventPageList) : null),
    ]);
    const answers = { issue, commentPageList, eventPageList };

    return isDeepStrictEqual(answers, kept) ? undefined : this.prepareOpenItem(state, answers);
  }

  private async fetchLabelParts({
    openPull,
    stored,
    kept,
  }: FetchLabelPartsOptions): Promise<Pick<OpenPullAnswers, 'activity' | 'eventPageList'>> {
    const { number, labels, head } = openPull;
    const hasApproved = this.checkHasLabel(labels, ['approved']);
    const hasLabel = hasApproved || this.checkHasLabel(labels, ['needsHuman', 'needsInput']);
    const [eventPageList, activity] = await Promise.all([
      kept?.eventPageList ??
        (hasLabel ? this.fetchEventPageList(number, stored?.eventPageList) : null),
      kept?.activity ??
        (hasApproved && !checkIsFromFork(openPull)
          ? this.fetchActivity(head.ref, stored?.activity)
          : null),
    ]);

    return { eventPageList, activity };
  }

  private prepareOpenItem(state: ItemState, answers: IssueAnswers | OpenPullAnswers): StoredItem {
    return { ...state, mergedAt: null, readAt: this.options.startedAt, answers };
  }

  private checkIsUnchanged({ number, updatedAt, headSha }: ItemState): boolean {
    const item = this.storedItemByNumber.get(number);

    return (
      item !== undefined &&
      item.headSha === headSha &&
      item.updatedAt.getTime() === updatedAt.getTime() &&
      item.readAt.getTime() >= updatedAt.getTime() + SETTLED_AFTER_MS
    );
  }

  private checkHasLabel(
    labelList: readonly { name: string }[],
    labelKeyList: readonly LabelKey[],
  ): boolean {
    const nameSet = new Set(
      labelKeyList.map((key) => this.options.config.labels[key].toLowerCase()),
    );

    return labelList.some(({ name }) => nameSet.has(name.toLowerCase()));
  }

  private async fetchFilePageList<T>({
    number,
    schema,
    storedPageList,
  }: FetchFileListOptions<T>): Promise<StoredAnswer<T[]>[]> {
    return this.options.pageReader.fetchPageList({
      path: `${this.options.path}/pulls/${number}/files?`,
      schema,
      storedPageList,
      checkIsLastPage: (_page, pageNumber) => pageNumber === LAST_FILE_PAGE,
    });
  }

  private async fetchCommentPageList(
    number: number,
    storedPageList: CommentPageList | null | undefined,
  ): Promise<CommentPageList> {
    return this.options.pageReader.fetchPageList({
      path: `${this.options.path}/issues/${number}/comments?`,
      schema: commentListSchema,
      storedPageList,
    });
  }

  private async fetchEventPageList(
    number: number,
    storedPageList: EventPageList | null | undefined,
  ): Promise<EventPageList> {
    return this.options.pageReader.fetchPageList({
      path: `${this.options.path}/issues/${number}/events?`,
      schema: eventListSchema,
      storedPageList,
    });
  }

  /** One page is enough, as in afk: the push of the head is one of the last ones of its branch. */
  private async fetchActivity(
    branch: string,
    stored: Activity | null | undefined,
  ): Promise<Activity> {
    const ref = encodeURIComponent(`refs/heads/${branch}`);

    return this.options.pageReader.fetchAnswer({
      path: `${this.options.path}/activity?ref=${ref}&per_page=${ACTIVITY_PAGE_SIZE}`,
      schema: activityListSchema,
      stored,
    });
  }
}
