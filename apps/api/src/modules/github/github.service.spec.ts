import { describe, expect, it, vi } from 'vitest';

import type { GitHubGateway } from './github-gateway';

import { GitHubService } from './github.service';

const NOW = new Date('2026-12-24T13:00:00Z');

describe('GitHubService', () => {
  it('passes the time and the merged pull requests of the gateway on', async () => {
    const repositoryList = [
      {
        repository: { owner: 'owner', name: 'demo' },
        readAt: '2026-12-24T13:00:00Z',
        failure: null,
        humanLoginList: ['owner'],
        pullRequestList: [],
      },
    ];
    const gateway: GitHubGateway = {
      getNow: () => NOW,
      fetchMergedList: vi.fn(async () => repositoryList),
    };
    const service = new GitHubService(gateway);

    expect(service.getNow()).toBe(NOW);
    expect(await service.fetchMergedList(NOW)).toBe(repositoryList);
    expect(gateway.fetchMergedList).toHaveBeenCalledWith(NOW);
  });
});
