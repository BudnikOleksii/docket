import { describe, expect, it, vi } from 'vitest';

import type { GitHubGateway } from './github-gateway';

import { GitHubError } from './github-error';
import { GitHubService } from './github.service';

const NOW = new Date('2026-12-24T13:00:00Z');

const CHECKED = { owner: 'owner', name: 'demo', readAt: null, failure: null };

const CONNECTION = { login: 'owner', failureCode: null, repositoryList: [] };

const change = async (): Promise<string> => 'changed';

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
      isRecorded: true,
      getNow: () => NOW,
      findCheckedList: vi.fn(async () => [CHECKED]),
      fetchConnection: vi.fn(async () => CONNECTION),
      addRepository: vi.fn(async () => ({ repository: CHECKED })),
      removeRepository: vi.fn(async () => undefined),
      fetchRepositoryList: vi.fn(async () => repositoryList),
      fetchRepository: vi.fn(async () => repositoryList[0]),
      findStoredRepository: vi.fn(async () => repositoryList[0]),
      changePullRequest: vi.fn(async () => undefined),
      answerItem: vi.fn(async () => undefined),
      createIssue: vi.fn(async () => undefined),
    };
    const service = new GitHubService(gateway);

    expect(service.getNow()).toBe(NOW);
    expect(await service.fetchRepositoryList(NOW)).toBe(repositoryList);
    expect(gateway.fetchRepositoryList).toHaveBeenCalledWith(NOW);

    const options = { owner: 'owner', name: 'demo', mergedSince: NOW };

    expect(await service.fetchRepository(options)).toBe(repositoryList[0]);
    expect(gateway.fetchRepository).toHaveBeenCalledWith(options);
  });

  it('passes the list and its changes on', async () => {
    const gateway = {
      isRecorded: true,
      findCheckedList: async () => [CHECKED],
      addRepository: vi.fn(async () => ({ repository: CHECKED })),
      removeRepository: vi.fn(async () => undefined),
    };
    const service = new GitHubService(gateway as unknown as GitHubGateway);
    const options = { owner: 'owner', name: 'demo', mergedSince: NOW };

    expect(service.checkIsRecorded()).toBe(true);
    expect(await service.findCheckedList()).toEqual([CHECKED]);
    expect(await service.addRepository(options)).toEqual({ repository: CHECKED });
    expect(gateway.addRepository).toHaveBeenCalledWith(options);
    expect(await service.removeRepository(CHECKED)).toBeUndefined();
    expect(gateway.removeRepository).toHaveBeenCalledWith(CHECKED);
  });

  it('passes the connection on', async () => {
    const gateway = { fetchConnection: async () => CONNECTION };

    expect(await new GitHubService(gateway as unknown as GitHubGateway).fetchConnection()).toBe(
      CONNECTION,
    );
  });

  it('passes the stored data of a repository on', async () => {
    const findStoredRepository = vi.fn(async () => undefined);
    const service = new GitHubService({ findStoredRepository } as unknown as GitHubGateway);
    const options = { owner: 'owner', name: 'demo', mergedSince: NOW };

    expect(await service.findStoredRepository(options)).toBeUndefined();
    expect(findStoredRepository).toHaveBeenCalledWith(options);
  });

  it('passes a change of a pull request on', async () => {
    const changePullRequest = vi.fn(async () => 'answer');
    const service = new GitHubService({ changePullRequest } as unknown as GitHubGateway);
    const key = { owner: 'owner', name: 'demo', number: 5 };

    expect(await service.changePullRequest(key, change)).toBe('answer');
    expect(changePullRequest).toHaveBeenCalledWith(key, change);
  });

  it('passes the creation of an issue on', async () => {
    const createIssue = vi.fn(async () => 'answer');
    const service = new GitHubService({ createIssue } as unknown as GitHubGateway);
    const key = { owner: 'owner', name: 'demo', number: 5 };
    const request = { title: 'Fix it', body: 'Broken.' };

    expect(await service.createIssue(key, request, change)).toBe('answer');
    expect(createIssue).toHaveBeenCalledWith(key, request, change);
  });

  it('passes an answer on', async () => {
    const answerItem = vi.fn(async () => 'answer');
    const service = new GitHubService({ answerItem } as unknown as GitHubGateway);
    const key = { owner: 'owner', name: 'demo', number: 6 };
    const request = { body: 'Yes.', isResuming: true };

    expect(await service.answerItem(key, request, change)).toBe('answer');
    expect(answerItem).toHaveBeenCalledWith(key, request, change);
  });

  it('knows the code of a failure of GitHub and of no other error', () => {
    const service = new GitHubService({} as unknown as GitHubGateway);

    expect(service.getFailureCode(new GitHubError({ code: 'ACCESS_DENIED' }))).toBe(
      'ACCESS_DENIED',
    );
    expect(service.getFailureCode(new Error('ACCESS_DENIED'))).toBeUndefined();
  });
});
