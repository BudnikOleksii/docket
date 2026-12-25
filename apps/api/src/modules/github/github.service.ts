import { Inject, Injectable } from '@nestjs/common';

import type { FetchRepositoryOptions, GitHubGateway, RepositoryItems } from './github-gateway';

import { GITHUB_GATEWAY } from './github-gateway';

@Injectable()
export class GitHubService {
  constructor(@Inject(GITHUB_GATEWAY) private readonly gateway: GitHubGateway) {}

  getNow(): Date {
    return this.gateway.getNow();
  }

  async fetchRepositoryList(mergedSince: Date): Promise<RepositoryItems[]> {
    return this.gateway.fetchRepositoryList(mergedSince);
  }

  async fetchRepository(options: FetchRepositoryOptions): Promise<RepositoryItems | undefined> {
    return this.gateway.fetchRepository(options);
  }
}
