import { describe, expect, it, vi } from 'vitest';

import type { GitHubService } from '../github/github.service';

import { QueueService } from './queue.service';

describe('QueueService', () => {
  it('asks for the merges of the last eight days and returns the days', async () => {
    const fetchMergedList = vi.fn(async () => [
      {
        repository: { owner: 'owner', name: 'demo' },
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
});
