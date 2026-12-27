import { Inject, Injectable } from '@nestjs/common';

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

import { GitHubService } from '../github/github.service';
import { getApprovalCase } from './approval-case';
import { getHeadReview } from './head-review';
import { checkIsHuman } from './human-comments';
import { getMergeFindings } from './merge-reasons';
import { DAY_COUNT, prepareQueueDayList } from './queue-days';
import { getRiskyFileList } from './risky-files';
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

interface MergedPullRequestState extends PullRequestReviews, ReturnType<typeof getMergeFindings> {
  kind: typeof ITEM_STATE.Merged;
  pullRequest: MergedPullRequest;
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

const prepareMergedState = (
  pullRequest: MergedPullRequest,
  repository: RepositoryItems,
): MergedPullRequestState => ({
  kind: ITEM_STATE.Merged,
  pullRequest,
  ...getMergeFindings({ pullRequest, humanLoginList: repository.humanLoginList }),
  ...prepareReviews(pullRequest, repository),
});

const prepareIssueState = (issue: OpenIssue, repository: RepositoryItems): OpenIssueState => ({
  kind: ITEM_STATE.OpenIssue,
  issue,
  ...getIssueDetails(issue, repository),
});

const findState = (repository: RepositoryItems, number: string): ItemState | undefined => {
  const checkHasNumber = (entry: { number: number }): boolean => `${entry.number}` === number;
  const openPullRequest = repository.openPullRequestList.find(checkHasNumber);

  if (openPullRequest !== undefined) {
    return prepareOpenState(openPullRequest, repository);
  }

  const mergedPullRequest = repository.pullRequestList.find(checkHasNumber);

  if (mergedPullRequest !== undefined) {
    return prepareMergedState(mergedPullRequest, repository);
  }

  const issue = repository.openIssueList.find(checkHasNumber);

  return issue && prepareIssueState(issue, repository);
};

@Injectable()
export class QueueService {
  constructor(@Inject(GitHubService) private readonly gitHubService: GitHubService) {}

  async list(timeZone: string): Promise<QueueResponseDto> {
    const now = this.gitHubService.getNow();
    const repositoryList = await this.gitHubService.fetchRepositoryList(getMergedSince(now));

    return {
      repositoryList: repositoryList.map((repository) => prepareCheckedRepository(repository)),
      waitingList: prepareWaitingList(repositoryList),
      dayList: prepareQueueDayList({ repositoryList, now, timeZone }),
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
  async fetchItem({ owner, name, number }: FetchItemOptions): Promise<ItemStateAnswer | undefined> {
    const repository = await this.gitHubService.fetchRepository({
      owner,
      name,
      mergedSince: getMergedSince(this.gitHubService.getNow()),
    });

    if (repository === undefined) {
      return undefined;
    }

    return {
      repository: prepareCheckedRepository(repository),
      state: findState(repository, number),
    };
  }
}
