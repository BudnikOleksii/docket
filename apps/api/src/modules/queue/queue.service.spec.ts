import { describe, expect, it, vi } from 'vitest';

import type { GitHubService } from '../github/github.service';

import { QueueService } from './queue.service';

const FAILURE = {
  code: 'GITHUB_NOT_ANSWERING',
  since: '2026-12-24T12:57:00Z',
  limitEndsAt: null,
};

describe('QueueService', () => {
  it('asks for the merges of the last eight days and returns the days', async () => {
    const fetchMergedList = vi.fn(async () => [
      {
        repository: { owner: 'owner', name: 'demo' },
        readAt: '2026-12-24T13:00:00Z',
        failure: null,
        humanLoginList: ['owner'],
        pullRequestList: [
          {
            number: 1,
            title: 'title',
            url: 'https://github.com/owner/demo/pull/1',
            body: null,
            authorLogin: 'owner',
            mergedAt: '2026-12-24T12:00:00Z',
            headSha: 'a',
            fileList: [],
            commentList: [],
          },
        ],
      },
    ]);
    const gitHubService = {
      getNow: () => new Date('2026-12-24T13:00:00Z'),
      fetchMergedList,
    } as unknown as GitHubService;

    const answer = await new QueueService(gitHubService).list('Europe/Kyiv');

    expect(fetchMergedList).toHaveBeenCalledWith(new Date('2026-12-16T13:00:00Z'));
    expect(answer).toMatchObject({
      dayList: [
        { date: '2026-12-24', rowList: [{ reasonList: [{ code: 'MERGED_PAST_REVIEW' }] }] },
      ],
    });
  });

  it('names every repository it checked, also one without merges, with the time of its data and its failure', async () => {
    const gitHubService = {
      getNow: () => new Date('2026-12-24T13:00:00Z'),
      fetchMergedList: async () => [
        {
          repository: { owner: 'owner', name: 'busy' },
          readAt: '2026-12-24T12:58:00Z',
          failure: null,
          humanLoginList: ['owner'],
          pullRequestList: [
            {
              number: 1,
              title: 'title',
              url: 'https://github.com/owner/busy/pull/1',
              body: null,
              authorLogin: 'owner',
              mergedAt: '2026-12-24T12:00:00Z',
              headSha: 'a',
              fileList: [],
              commentList: [],
            },
          ],
        },
        {
          repository: { owner: 'owner', name: 'silent' },
          readAt: '2026-12-24T12:55:00Z',
          failure: FAILURE,
          humanLoginList: ['owner'],
          pullRequestList: [],
        },
      ],
    } as unknown as GitHubService;

    const { repositoryList, dayList } = await new QueueService(gitHubService).list('Europe/Kyiv');

    expect(repositoryList).toEqual([
      { owner: 'owner', name: 'busy', readAt: '2026-12-24T12:58:00Z', failure: null },
      { owner: 'owner', name: 'silent', readAt: '2026-12-24T12:55:00Z', failure: FAILURE },
    ]);
    expect(dayList).toHaveLength(1);
    expect(dayList[0]?.rowList.map(({ repository }) => repository.name)).toEqual(['busy']);
  });
});
