import { describe, expect, it, vi } from 'vitest';

import type { GitHubGateway } from './github-gateway';

import { GitHubService } from './github.service';

const NOW = new Date('2026-12-24T13:00:00Z');

describe('GitHubService', () => {
  it('passes the time and the repositories of the gateway on', async () => {
    const repositoryList = [
      {
        repository: { owner: 'owner', name: 'demo' },
        readAt: '2026-12-24T13:00:00Z',
        failure: null,
        humanLoginList: ['owner'],
        labelNames: { approved: 'a', needsHuman: 'b', needsInput: 'c' },
        riskyPathList: [],
        branchPrefix: null,
        pullRequestList: [],
        openPullRequestList: [],
        openIssueList: [],
      },
    ];
    const gateway: GitHubGateway = {
      getNow: () => NOW,
      fetchRepositoryList: vi.fn(async () => repositoryList),
      fetchRepository: vi.fn(async () => repositoryList[0]),
    };
    const service = new GitHubService(gateway);

    expect(service.getNow()).toBe(NOW);
    expect(await service.fetchRepositoryList(NOW)).toBe(repositoryList);
    expect(gateway.fetchRepositoryList).toHaveBeenCalledWith(NOW);

    const options = { owner: 'owner', name: 'demo', mergedSince: NOW };

    expect(await service.fetchRepository(options)).toBe(repositoryList[0]);
    expect(gateway.fetchRepository).toHaveBeenCalledWith(options);
  });
});
