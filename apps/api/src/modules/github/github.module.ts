import { Module } from '@nestjs/common';

import type { Env } from '../../app/env.schema';
import type { GitHubGateway } from './github-gateway';
import type { GitHubOptions } from './github-options';

import { ENV, GITHUB_SOURCE } from '../../app/env.schema';
import { FixtureGitHubGateway } from './fixture-github-gateway';
import { GitHubClient } from './github-client';
import { GITHUB_GATEWAY } from './github-gateway';
import { DEFAULT_GITHUB_OPTIONS, GITHUB_OPTIONS } from './github-options';
import { GitHubRepository } from './github.repository';
import { GitHubService } from './github.service';
import { LiveGitHubGateway } from './live-github-gateway';

const prepareGateway = (
  env: Env,
  gitHubRepository: GitHubRepository,
  { baseUrl, requestTimeoutMs, maxWaitMs }: GitHubOptions,
): GitHubGateway =>
  env.DOCKET_GITHUB === GITHUB_SOURCE.Live
    ? new LiveGitHubGateway({
        client: new GitHubClient({ token: env.DOCKET_GITHUB_TOKEN, baseUrl, requestTimeoutMs }),
        gitHubRepository,
        repositoryList: env.DOCKET_REPOSITORIES,
        maxWaitMs,
      })
    : new FixtureGitHubGateway();

@Module({
  providers: [
    GitHubService,
    GitHubRepository,
    { provide: GITHUB_OPTIONS, useValue: DEFAULT_GITHUB_OPTIONS },
    {
      provide: GITHUB_GATEWAY,
      inject: [ENV, GitHubRepository, GITHUB_OPTIONS],
      useFactory: prepareGateway,
    },
  ],
  exports: [GitHubService],
})
export class GitHubModule {}
