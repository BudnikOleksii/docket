import { Inject, Injectable } from '@nestjs/common';

import type { Env } from '../../app/env.schema';

import { ENV, GITHUB_SOURCE } from '../../app/env.schema';
import { RepositoryListRepository } from './repository-list.repository';

@Injectable()
export class RepositoryImportService {
  constructor(
    @Inject(ENV) private readonly env: Env,
    @Inject(RepositoryListRepository)
    private readonly repositoryListRepository: RepositoryListRepository,
  ) {}

  /** Before the API accepts requests. Recorded data has no list in the database. */
  async importOnce(): Promise<void> {
    if (this.env.DOCKET_GITHUB === GITHUB_SOURCE.Live) {
      await this.repositoryListRepository.importOnce(this.env.DOCKET_REPOSITORIES);
    }
  }
}
