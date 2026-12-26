import { Inject, Injectable } from '@nestjs/common';

import type { RepositoryFailureCode } from '@docket/config/src/repository/repository-failure-code';

import type {
  FetchRepositoryOptions,
  GitHubGateway,
  PullRequestChange,
  PullRequestKey,
  RepositoryItems,
} from './github-gateway';

import { GitHubError } from './github-error';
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

  async changePullRequest<T>(
    key: PullRequestKey,
    change: (pullRequest: PullRequestChange) => Promise<T>,
  ): Promise<T | undefined> {
    return this.gateway.changePullRequest(key, change);
  }

  /** Why GitHub did not do a step of a change; nothing for an error that is not about GitHub. */
  getFailureCode(error: unknown): RepositoryFailureCode | undefined {
    return error instanceof GitHubError ? error.code : undefined;
  }
}
