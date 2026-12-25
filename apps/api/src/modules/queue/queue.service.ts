import { Inject, Injectable } from '@nestjs/common';

import type { QueueResponseDto } from './dtos/queue-response.dto';

import { GitHubService } from '../github/github.service';
import { DAY_COUNT, prepareQueueDayList } from './queue-days';

const DAY_MS = 86_400_000;
const FETCH_WINDOW_MS = (DAY_COUNT + 1) * DAY_MS;

@Injectable()
export class QueueService {
  constructor(@Inject(GitHubService) private readonly gitHubService: GitHubService) {}

  async list(timeZone: string): Promise<QueueResponseDto> {
    const now = this.gitHubService.getNow();
    const repositoryList = await this.gitHubService.fetchMergedList(
      new Date(now.getTime() - FETCH_WINDOW_MS),
    );

    return {
      repositoryList: repositoryList.map(({ repository, readAt, failure }) => ({
        ...repository,
        readAt,
        failure,
      })),
      dayList: prepareQueueDayList({ repositoryList, now, timeZone }),
    };
  }
}
