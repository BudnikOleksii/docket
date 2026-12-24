import { Inject, Injectable } from '@nestjs/common';

import type { GitHubGateway, RepositoryMerges } from './github-gateway';

import { GITHUB_GATEWAY } from './github-gateway';

@Injectable()
export class GitHubService {
  constructor(@Inject(GITHUB_GATEWAY) private readonly gateway: GitHubGateway) {}

  getNow(): Date {
    return this.gateway.getNow();
  }

  async fetchMergedList(mergedSince: Date): Promise<RepositoryMerges[]> {
    return this.gateway.fetchMergedList(mergedSince);
  }
}
