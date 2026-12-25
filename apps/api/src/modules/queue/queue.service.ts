import { Inject, Injectable } from '@nestjs/common';

import { ITEM_STATE } from '@docket/config/src/item/item-state';

import type { CheckedRepositoryDto } from '../../shared/dtos/checked-repository.dto';
import type { WaitingReasonDto } from '../../shared/dtos/waiting-reason.dto';
import type { QueueResponseDto } from './dtos/queue-response.dto';
import type {
  DiffFile,
  MergedPullRequest,
  OpenPullRequest,
  RepositoryItems,
} from './queue-input.types';

import { GitHubService } from '../github/github.service';
import { getHeadReview } from './head-review';
import { getMergeFindings } from './merge-reasons';
import { DAY_COUNT, prepareQueueDayList } from './queue-days';
import { getRiskyFileList } from './risky-files';
import { getStoryReview } from './story-review';
import { getReason, prepareWaitingList } from './waiting-list';

const DAY_MS = 86_400_000;
const FETCH_WINDOW_MS = (DAY_COUNT + 1) * DAY_MS;

interface FetchPullRequestOptions {
  owner: string;
  name: string;
  /** As it is in the address, so whatever is not a number of a pull request is just not found. */
  number: string;
}

interface PullRequestReviews {
  headReview: ReturnType<typeof getHeadReview>;
  storyReview: ReturnType<typeof getStoryReview>;
}

interface OpenPullRequestState extends PullRequestReviews {
  kind: typeof ITEM_STATE.Open;
  pullRequest: OpenPullRequest;
  reason: WaitingReasonDto | null;
  riskyFileList: DiffFile[];
}

interface MergedPullRequestState extends PullRequestReviews, ReturnType<typeof getMergeFindings> {
  kind: typeof ITEM_STATE.Merged;
  pullRequest: MergedPullRequest;
}

export type PullRequestState = MergedPullRequestState | OpenPullRequestState;

interface PullRequestAnswer {
  repository: CheckedRepositoryDto;
  /** Undefined when no pull request that Docket keeps has the number. */
  state: PullRequestState | undefined;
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
  reason: getReason(pullRequest, repository),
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

const findState = (repository: RepositoryItems, number: string): PullRequestState | undefined => {
  const checkHasNumber = (entry: { number: number }): boolean => `${entry.number}` === number;
  const openPullRequest = repository.openPullRequestList.find(checkHasNumber);

  if (openPullRequest !== undefined) {
    return prepareOpenState(openPullRequest, repository);
  }

  const mergedPullRequest = repository.pullRequestList.find(checkHasNumber);

  return mergedPullRequest && prepareMergedState(mergedPullRequest, repository);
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

  /** Gives nothing for a repository that Docket does not read. */
  async fetchPullRequest({
    owner,
    name,
    number,
  }: FetchPullRequestOptions): Promise<PullRequestAnswer | undefined> {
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
