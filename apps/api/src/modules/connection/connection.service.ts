import { Inject, Injectable } from '@nestjs/common';

import type { ConnectionResponseDto } from './dtos/connection-response.dto';

import { GitHubService } from '../github/github.service';

@Injectable()
export class ConnectionService {
  constructor(@Inject(GitHubService) private readonly gitHubService: GitHubService) {}

  async check(): Promise<ConnectionResponseDto> {
    return {
      isRecorded: this.gitHubService.checkIsRecorded(),
      ...(await this.gitHubService.fetchConnection()),
    };
  }
}
