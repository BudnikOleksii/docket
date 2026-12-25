import { Inject, Injectable } from '@nestjs/common';

import type { CheckedRepositoryDto } from '../../shared/dtos/checked-repository.dto';
import type { WaitingReasonDto } from '../../shared/dtos/waiting-reason.dto';
import type { QueueResponseDto } from './dtos/queue-response.dto';
import type { DiffFile, OpenPullRequest, RepositoryItems } from './queue-input.types';

import { GitHubService } from '../github/github.service';
import { getHeadReview } from './head-review';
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

interface OpenPullRequestState {
  pullRequest: OpenPullRequest;
  reason: WaitingReasonDto | null;
  headReview: ReturnType<typeof getHeadReview>;
  storyReview: ReturnType<typeof getStoryReview>;
  riskyFileList: DiffFile[];
}

interface PullRequestAnswer {
  repository: CheckedRepositoryDto;
  /** Undefined when no open pull request has the number. */
  state: OpenPullRequestState | undefined;
}

/** One window for every request: a reading deletes the stored merges that are outside of its own. */
const getMergedSince = (now: Date): Date => new Date(now.getTime() - FETCH_WINDOW_MS);

const prepareCheckedRepository = ({
  repository,
  readAt,
  failure,
}: RepositoryItems): CheckedRepositoryDto => ({ ...repository, readAt, failure });

const prepareState = (
  pullRequest: OpenPullRequest,
  repository: RepositoryItems,
): OpenPullRequestState => ({
  pullRequest,
  reason: getReason(pullRequest, repository),
  headReview: getHeadReview(pullRequest, repository.humanLoginList),
  storyReview: getStoryReview(pullRequest, repository.humanLoginList),
  riskyFileList: getRiskyFileList({
    fileList: pullRequest.fileList,
    riskyPathList: repository.riskyPathList,
  }),
});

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

    const pullRequest = repository.openPullRequestList.find(
      (entry) => `${entry.number}` === number,
    );

    return {
      repository: prepareCheckedRepository(repository),
      state: pullRequest && prepareState(pullRequest, repository),
    };
  }
}
