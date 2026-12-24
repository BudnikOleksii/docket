import { Module } from '@nestjs/common';

import { FixtureGitHubGateway } from './fixture-github-gateway';
import { GITHUB_GATEWAY } from './github-gateway';
import { GitHubService } from './github.service';

@Module({
  providers: [GitHubService, { provide: GITHUB_GATEWAY, useClass: FixtureGitHubGateway }],
  exports: [GitHubService],
})
export class GitHubModule {}
