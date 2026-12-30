import { describe, expect, it } from 'vitest';

import type { GitHubService } from '../github/github.service';

import { ConnectionService } from './connection.service';

describe('ConnectionService', () => {
  it.each([true, false])('says what is known, recorded: %s', async (isRecorded) => {
    const connection = { login: null, failureCode: 'TOKEN_REFUSED', repositoryList: [] };
    const gitHubService = {
      checkIsRecorded: () => isRecorded,
      fetchConnection: async () => connection,
    };
    const service = new ConnectionService(gitHubService as unknown as GitHubService);

    expect(await service.check()).toEqual({ isRecorded, ...connection });
  });
});
