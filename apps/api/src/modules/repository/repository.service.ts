import { HttpException, HttpStatus, Inject, Injectable } from '@nestjs/common';

import type { RepositoryName } from '@docket/config/src/repository/repository-name';
import type { RepositoryRefusalCode } from '@docket/config/src/repository/repository-refusal-code';
import { REPOSITORY_REFUSAL_CODE } from '@docket/config/src/repository/repository-refusal-code';

import type { CheckedRepositoryDto } from '../../shared/dtos/checked-repository.dto';
import type { RepositoryListResponseDto } from './dtos/repository-list-response.dto';
import type { RepositoryRefusalDto } from './dtos/repository-refusal.dto';

import { getMergedSince } from '../../shared/merge-window';
import { GitHubService } from '../github/github.service';

const STATUS_BY_CODE: Record<RepositoryRefusalCode, HttpStatus> = {
  [REPOSITORY_REFUSAL_CODE.RecordedData]: HttpStatus.CONFLICT,
  [REPOSITORY_REFUSAL_CODE.AlreadyListed]: HttpStatus.CONFLICT,
  [REPOSITORY_REFUSAL_CODE.GitHubFailed]: HttpStatus.BAD_GATEWAY,
};

const prepareRefusal = (refusal: RepositoryRefusalDto): HttpException =>
  new HttpException(refusal, STATUS_BY_CODE[refusal.code]);

@Injectable()
export class RepositoryService {
  constructor(@Inject(GitHubService) private readonly gitHubService: GitHubService) {}

  async list(): Promise<RepositoryListResponseDto> {
    return {
      isRecorded: this.gitHubService.checkIsRecorded(),
      repositoryList: await this.gitHubService.findCheckedList(),
    };
  }

  async add(repository: RepositoryName): Promise<CheckedRepositoryDto> {
    const { refusal, repository: addedRepository } = await this.gitHubService.addRepository({
      ...repository,
      mergedSince: getMergedSince(this.gitHubService.getNow()),
    });

    if (refusal !== undefined) {
      throw prepareRefusal(refusal);
    }

    return addedRepository;
  }

  async remove(repository: RepositoryName): Promise<void> {
    const refusal = await this.gitHubService.removeRepository(repository);

    if (refusal !== undefined) {
      throw prepareRefusal(refusal);
    }
  }
}
