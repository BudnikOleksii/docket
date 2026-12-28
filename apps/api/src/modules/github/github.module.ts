import { Module } from '@nestjs/common';

import type { Env } from '../../app/env.schema';
import type { GitHubGateway } from './github-gateway';
import type { GitHubOptions } from './github-options';

import { ENV, GITHUB_SOURCE } from '../../app/env.schema';
import { SeenModule } from '../seen/seen.module';
import { SeenService } from '../seen/seen.service';
import { FixtureGitHubGateway } from './fixture-github-gateway';
import { GitHubClient } from './github-client';
import { GITHUB_GATEWAY } from './github-gateway';
import { DEFAULT_GITHUB_OPTIONS, GITHUB_OPTIONS } from './github-options';
import { GitHubRepository } from './github.repository';
import { GitHubService } from './github.service';
import { LiveGitHubGateway } from './live-github-gateway';
import { RepositoryImportService } from './repository-import.service';
import { RepositoryListRepository } from './repository-list.repository';

interface GatewayDependencies {
  gitHubRepository: GitHubRepository;
  repositoryListRepository: RepositoryListRepository;
  seenService: SeenService;
}

const prepareGateway = (
  env: Env,
  { baseUrl, requestTimeoutMs, maxWaitMs }: GitHubOptions,
  { seenService, ...repositories }: GatewayDependencies,
): GitHubGateway =>
  env.DOCKET_GITHUB === GITHUB_SOURCE.Live
    ? new LiveGitHubGateway({
        client: new GitHubClient({ token: env.DOCKET_GITHUB_TOKEN, baseUrl, requestTimeoutMs }),
        ...repositories,
        moveMarks: async (from, target) => seenService.move(from, target),
        maxWaitMs,
      })
    : new FixtureGitHubGateway();

@Module({
  imports: [SeenModule],
  providers: [
    GitHubService,
    GitHubRepository,
    RepositoryListRepository,
    RepositoryImportService,
    { provide: GITHUB_OPTIONS, useValue: DEFAULT_GITHUB_OPTIONS },
    {
      provide: GITHUB_GATEWAY,
      inject: [ENV, GITHUB_OPTIONS, GitHubRepository, RepositoryListRepository, SeenService],
      useFactory: (
        env: Env,
        options: GitHubOptions,
        ...[gitHubRepository, repositoryListRepository, seenService]: [
          GitHubRepository,
          RepositoryListRepository,
          SeenService,
        ]
      ) =>
        prepareGateway(env, options, { gitHubRepository, repositoryListRepository, seenService }),
    },
  ],
  exports: [GitHubService],
})
export class GitHubModule {}
