import { Inject, Injectable, NotFoundException } from '@nestjs/common';

import { ITEM_ERROR_CODE } from '@docket/config/src/item/item-error-code';
import { ITEM_STATE } from '@docket/config/src/item/item-state';

import type { CheckedRepositoryDto } from '../../shared/dtos/checked-repository.dto';
import type { PullRequestState } from '../queue/queue.service';
import type { ItemAnswerDto } from './dtos/item-answer.dto';
import type { ItemNotKnownDto } from './dtos/item-not-known.dto';
import type { ItemResponseDto } from './dtos/item-response.dto';
import type { MergedItemResponseDto } from './dtos/merged-item-response.dto';
import type { PullRequestItemDto } from './dtos/pull-request-item.dto';

import { QueueService } from '../queue/queue.service';
import { getFileDiffUrl } from './get-file-diff-url';
import { getFileGroup } from './get-file-group';
import { getFileUrl } from './get-file-url';
import { prepareReviewItemList } from './prepare-review-item-list';

interface FindItemOptions {
  owner: string;
  repo: string;
  number: string;
}

type StateOf<Kind extends PullRequestState['kind']> = Extract<PullRequestState, { kind: Kind }>;

const prepareNotKnown = (repository: CheckedRepositoryDto | null): NotFoundException => {
  const answer: ItemNotKnownDto = { code: ITEM_ERROR_CODE.ItemNotKnown, repository };

  return new NotFoundException(answer);
};

const preparePullRequestItem = (
  repository: CheckedRepositoryDto,
  { pullRequest, headReview, storyReview }: PullRequestState,
): PullRequestItemDto => ({
  repository,
  number: pullRequest.number,
  title: pullRequest.title,
  url: pullRequest.url,
  headSha: pullRequest.headSha,
  headReview,
  storyReview: {
    ...storyReview,
    itemList: prepareReviewItemList({
      itemList: storyReview.itemList,
      repository,
      sha: pullRequest.headSha,
    }),
  },
  fileCount: pullRequest.fileList.length,
});

const prepareOpenItem = (
  repository: CheckedRepositoryDto,
  state: StateOf<typeof ITEM_STATE.Open>,
): ItemResponseDto => {
  const { kind, pullRequest, reason, riskyFileList } = state;

  return {
    ...preparePullRequestItem(repository, state),
    state: kind,
    reason,
    lineCount: pullRequest.fileList.reduce((sum, { lineCount }) => sum + lineCount, 0),
    riskyFileList: riskyFileList.map((file) => ({
      path: file.path,
      previousPath: file.previousPath ?? null,
      group: getFileGroup(file),
      addedCount: file.addedCount,
      deletedCount: file.deletedCount,
      patch: file.patch,
      url: getFileUrl({ repository, pullRequest, file }),
    })),
  };
};

/** A part of the sum would be a wrong number, so one unknown count makes all of it unknown. */
const getMergedLineCount = (fileList: readonly { lineCount: number | null }[]): number | null =>
  fileList.reduce<number | null>(
    (sum, { lineCount }) => (sum === null || lineCount === null ? null : sum + lineCount),
    0,
  );

const prepareMergedItem = (
  repository: CheckedRepositoryDto,
  state: StateOf<typeof ITEM_STATE.Merged>,
): MergedItemResponseDto => {
  const { kind, pullRequest, reasonList, questionList, changedSpecList } = state;

  return {
    ...preparePullRequestItem(repository, state),
    state: kind,
    mergedAt: pullRequest.mergedAt,
    lineCount: getMergedLineCount(pullRequest.fileList),
    reasonList,
    questionList,
    changedSpecList: changedSpecList.map(({ capability, path }) => ({
      capability,
      url: getFileDiffUrl({ url: pullRequest.url, path }),
    })),
  };
};

@Injectable()
export class ItemService {
  constructor(@Inject(QueueService) private readonly queueService: QueueService) {}

  async find({ owner, repo, number }: FindItemOptions): Promise<ItemAnswerDto> {
    const answer = await this.queueService.fetchPullRequest({ owner, name: repo, number });

    if (answer?.state === undefined) {
      throw prepareNotKnown(answer?.repository ?? null);
    }

    const { repository, state } = answer;

    return state.kind === ITEM_STATE.Open
      ? prepareOpenItem(repository, state)
      : prepareMergedItem(repository, state);
  }
}
