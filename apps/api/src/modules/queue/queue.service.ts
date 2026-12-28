import { Inject, Injectable } from '@nestjs/common';

import { WHOLE_ROW_KEY } from '@docket/config/src/decision/whole-row-key';
import { ITEM_STATE } from '@docket/config/src/item/item-state';

import type { ApprovalCase } from '../../shared/approval-case';
import type { CheckedRepositoryDto } from '../../shared/dtos/checked-repository.dto';
import type { RepositoryRules } from './approval-case';
import type { QueueResponseDto } from './dtos/queue-response.dto';
import type {
  DiffFile,
  MergedPullRequest,
  OpenIssue,
  OpenPullRequest,
  RepositoryItems,
} from './queue-input.types';
import type { SeenKeyFinder } from './seen-keys';

import { GitHubService } from '../github/github.service';
import { SeenService } from '../seen/seen.service';
import { getApprovalCase } from './approval-case';
import { getHeadReview } from './head-review';
import { checkIsHuman } from './human-comments';
import { getMergeFindings } from './merge-reasons';
import { DAY_COUNT, prepareQueueDayList } from './queue-days';
import { getRiskyFileList } from './risky-files';
import { prepareSeenKeyFinder } from './seen-keys';
import { getStoryReview } from './story-review';
import { getIssueDetails, getPullRequestDetails } from './waiting-details';
import { prepareWaitingList } from './waiting-list';
import { checkIsAnsweredSince } from './waiting-reasons';

const DAY_MS = 86_400_000;
const FETCH_WINDOW_MS = (DAY_COUNT + 1) * DAY_MS;

interface FetchItemOptions {
  owner: string;
  name: string;
  /** As it is in the address, so whatever is not a number of an item is just not found. */
  number: string;
}

interface PullRequestReviews {
  headReview: ReturnType<typeof getHeadReview>;
  storyReview: ReturnType<typeof getStoryReview>;
}

interface OpenPullRequestState
  extends PullRequestReviews, ReturnType<typeof getPullRequestDetails> {
  kind: typeof ITEM_STATE.Open;
  pullRequest: OpenPullRequest;
  riskyFileList: DiffFile[];
}

type MergeFindings = ReturnType<typeof getMergeFindings>;

type MarkedQuestion = MergeFindings['questionList'][number];

interface QuestionWithIssue extends MarkedQuestion {
  issueNumber: number | null;
}

interface MergedPullRequestState extends PullRequestReviews, Omit<MergeFindings, 'questionList'> {
  kind: typeof ITEM_STATE.Merged;
  pullRequest: MergedPullRequest;
  questionList: QuestionWithIssue[];
  /** Of the issue that was created from the whole row, also when it has questions now. */
  issueNumber: number | null;
}

interface OpenIssueState extends ReturnType<typeof getIssueDetails> {
  kind: typeof ITEM_STATE.OpenIssue;
  issue: OpenIssue;
}

export type PullRequestState = MergedPullRequestState | OpenPullRequestState;

export type ItemState = OpenIssueState | PullRequestState;

interface ItemStateAnswer {
  repository: CheckedRepositoryDto;
  /** Undefined when nothing that Docket keeps has the number. */
  state: ItemState | undefined;
}

interface PrepareMergedStateOptions {
  pullRequest: MergedPullRequest;
  repository: RepositoryItems;
  seenKeySet: ReadonlySet<string>;
  issueList: Awaited<ReturnType<SeenService['findIssueList']>>;
}

/** One window for every request: a reading deletes the stored merges that are outside of its own. */
const getMergedSince = (now: Date): Date => new Date(now.getTime() - FETCH_WINDOW_MS);

const prepareCheckedRepository = ({
  repository,
  readAt,
  failure,
}: RepositoryItems): CheckedRepositoryDto => ({ ...repository, readAt, failure });

const prepareReviews = (
  pullRequest: MergedPullRequest | OpenPullRequest,
  { humanLoginList }: RepositoryItems,
): PullRequestReviews => ({
  headReview: getHeadReview(pullRequest, humanLoginList),
  storyReview: getStoryReview(pullRequest, humanLoginList),
});

const prepareOpenState = (
  pullRequest: OpenPullRequest,
  repository: RepositoryItems,
): OpenPullRequestState => ({
  kind: ITEM_STATE.Open,
  pullRequest,
  ...getPullRequestDetails(pullRequest, repository),
  ...prepareReviews(pullRequest, repository),
  riskyFileList: getRiskyFileList({
    fileList: pullRequest.fileList,
    riskyPathList: repository.riskyPathList,
  }),
});

const prepareQuestion = (
  question: MarkedQuestion,
  issueNumber: number | null = null,
): QuestionWithIssue => ({ ...question, issueNumber });

const prepareMergedState = ({
  pullRequest,
  repository,
  seenKeySet,
  issueList,
}: PrepareMergedStateOptions): MergedPullRequestState => {
  const { questionList, ...findings } = getMergeFindings({
    pullRequest,
    humanLoginList: repository.humanLoginList,
    seenKeySet,
  });
  const issueNumberByKey = new Map(
    issueList.map(({ itemKey, issueNumber }) => [itemKey, issueNumber]),
  );

  return {
    kind: ITEM_STATE.Merged,
    pullRequest,
    ...findings,
    questionList: questionList.map((question) =>
      prepareQuestion(question, issueNumberByKey.get(question.key)),
    ),
    issueNumber: issueNumberByKey.get(WHOLE_ROW_KEY) ?? null,
    ...prepareReviews(pullRequest, repository),
  };
};

const prepareIssueState = (issue: OpenIssue, repository: RepositoryItems): OpenIssueState => ({
  kind: ITEM_STATE.OpenIssue,
  issue,
  ...getIssueDetails(issue, repository),
});

const findByNumber = <T extends { number: number }>(
  list: readonly T[],
  number: string,
): T | undefined => list.find((entry) => `${entry.number}` === number);

const findOpenState = (repository: RepositoryItems, number: string): ItemState | undefined => {
  const pullRequest = findByNumber(repository.openPullRequestList, number);

  if (pullRequest !== undefined) {
    return prepareOpenState(pullRequest, repository);
  }

  const issue = findByNumber(repository.openIssueList, number);

  return issue && prepareIssueState(issue, repository);
};

@Injectable()
export class QueueService {
  constructor(
    @Inject(GitHubService) private readonly gitHubService: GitHubService,
    @Inject(SeenService) private readonly seenService: SeenService,
  ) {}

  async list(timeZone: string): Promise<QueueResponseDto> {
    const now = this.gitHubService.getNow();
    const repositoryList = await this.gitHubService.fetchRepositoryList(getMergedSince(now));
    const findSeenKeys = await this.fetchSeenKeyFinder(repositoryList);

    return {
      repositoryList: repositoryList.map((repository) => prepareCheckedRepository(repository)),
      waitingList: prepareWaitingList(repositoryList),
      dayList: prepareQueueDayList({ repositoryList, now, timeZone, findSeenKeys }),
    };
  }

  /** The rule of the reason "approval needed", for data that was read outside of the queue. */
  getApprovalCase(pullRequest: OpenPullRequest, rules: RepositoryRules): ApprovalCase {
    return getApprovalCase(pullRequest, rules);
  }

  /** Has the owner written since the agent stopped the last time? */
  checkIsStopAnswered(issue: OpenIssue, { humanLoginList, labelNames }: RepositoryRules): boolean {
    return checkIsAnsweredSince(issue, humanLoginList, labelNames.needsHuman);
  }

  /** Do the scripts of afk count a comment of this login as one of the owner? */
  checkIsOwner(login: string | null, { humanLoginList }: RepositoryRules): boolean {
    return checkIsHuman(login, humanLoginList);
  }

  /** Gives nothing for a repository that Docket does not read. */
  async fetchItem({ number, ...key }: FetchItemOptions): Promise<ItemStateAnswer | undefined> {
    const mergedSince = getMergedSince(this.gitHubService.getNow());

    return this.prepareAnswer(
      await this.gitHubService.fetchRepository({ ...key, mergedSince }),
      number,
    );
  }

  /** The same from the data that is stored, however old it is: GitHub is not asked. */
  async findStoredItem({ number, ...key }: FetchItemOptions): Promise<ItemStateAnswer | undefined> {
    const mergedSince = getMergedSince(this.gitHubService.getNow());

    return this.prepareAnswer(
      await this.gitHubService.findStoredRepository({ ...key, mergedSince }),
      number,
    );
  }

  private async prepareAnswer(
    repository: RepositoryItems | undefined,
    number: string,
  ): Promise<ItemStateAnswer | undefined> {
    return (
      repository && {
        repository: prepareCheckedRepository(repository),
        state:
          findOpenState(repository, number) ?? (await this.findMergedState(repository, number)),
      }
    );
  }

  private async findMergedState(
    repository: RepositoryItems,
    number: string,
  ): Promise<MergedPullRequestState | undefined> {
    const pullRequest = findByNumber(repository.pullRequestList, number);

    if (pullRequest === undefined) {
      return undefined;
    }

    const [findSeenKeys, issueList] = await Promise.all([
      this.fetchSeenKeyFinder([repository]),
      this.seenService.findIssueList({ ...repository.repository, number: pullRequest.number }),
    ]);

    return prepareMergedState({
      pullRequest,
      repository,
      seenKeySet: findSeenKeys(repository.repository, pullRequest.number),
      issueList,
    });
  }

  private async fetchSeenKeyFinder(
    repositoryList: readonly RepositoryItems[],
  ): Promise<SeenKeyFinder> {
    return prepareSeenKeyFinder(
      await this.seenService.findMarkList(repositoryList.map(({ repository }) => repository)),
    );
  }
}
