import { Inject, Injectable, NotFoundException } from '@nestjs/common';

import { ITEM_ERROR_CODE } from '@docket/config/src/item/item-error-code';

import type { CheckedRepositoryDto } from '../../shared/dtos/checked-repository.dto';
import type { ItemNotKnownDto } from './dtos/item-not-known.dto';
import type { ItemResponseDto } from './dtos/item-response.dto';

import { QueueService } from '../queue/queue.service';
import { getFileGroup } from './get-file-group';
import { getFileUrl } from './get-file-url';
import { prepareReviewItemList } from './prepare-review-item-list';

interface FindItemOptions {
  owner: string;
  repo: string;
  number: string;
}

const prepareNotKnown = (repository: CheckedRepositoryDto | null): NotFoundException => {
  const answer: ItemNotKnownDto = { code: ITEM_ERROR_CODE.ItemNotKnown, repository };

  return new NotFoundException(answer);
};

@Injectable()
export class ItemService {
  constructor(@Inject(QueueService) private readonly queueService: QueueService) {}

  async find({ owner, repo, number }: FindItemOptions): Promise<ItemResponseDto> {
    const answer = await this.queueService.fetchPullRequest({ owner, name: repo, number });

    if (answer?.state === undefined) {
      throw prepareNotKnown(answer?.repository ?? null);
    }

    const { repository, state } = answer;
    const { pullRequest, reason, headReview, storyReview, riskyFileList } = state;
    const { fileList } = pullRequest;

    return {
      repository,
      number: pullRequest.number,
      title: pullRequest.title,
      url: pullRequest.url,
      headSha: pullRequest.headSha,
      reason,
      headReview,
      storyReview: {
        ...storyReview,
        itemList: prepareReviewItemList({
          itemList: storyReview.itemList,
          repository,
          sha: pullRequest.headSha,
        }),
      },
      fileCount: fileList.length,
      lineCount: fileList.reduce((sum, { lineCount }) => sum + lineCount, 0),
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
  }
}
