import { describe, expect, it, vi } from 'vitest';

import type { GitHubService } from '../github/github.service';

import { QueueService } from './queue.service';

const NOTHING_OPEN = {
  labelNames: { approved: 'approved', needsHuman: 'needs human', needsInput: 'needs input' },
  riskyPathList: [],
  branchPrefix: null,
  openPullRequestList: [],
  openIssueList: [],
};
const FAILURE = {
  code: 'GITHUB_NOT_ANSWERING',
  since: '2026-12-24T12:57:00Z',
  limitEndsAt: null,
};

describe('QueueService', () => {
  it('asks for the merges of the last eight days and returns the days', async () => {
    const fetchRepositoryList = vi.fn(async () => [
      {
        repository: { owner: 'owner', name: 'demo' },
        readAt: '2026-12-24T13:00:00Z',
        failure: null,
        humanLoginList: ['owner'],
        ...NOTHING_OPEN,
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
      fetchRepositoryList,
    } as unknown as GitHubService;

    const answer = await new QueueService(gitHubService).list('Europe/Kyiv');

    expect(fetchRepositoryList).toHaveBeenCalledWith(new Date('2026-12-16T13:00:00Z'));
    expect(answer).toMatchObject({
      dayList: [
        { date: '2026-12-24', rowList: [{ reasonList: [{ code: 'MERGED_PAST_REVIEW' }] }] },
      ],
    });
  });

  it('returns what waits, whatever the time zone is', async () => {
    const gitHubService = {
      getNow: () => new Date('2026-12-24T13:00:00Z'),
      fetchRepositoryList: async () => [
        {
          repository: { owner: 'owner', name: 'demo' },
          readAt: '2026-12-24T13:00:00Z',
          failure: null,
          humanLoginList: ['owner'],
          ...NOTHING_OPEN,
          pullRequestList: [],
          openIssueList: [
            {
              number: 2,
              title: '<b>title</b>',
              url: 'https://github.com/owner/demo/issues/2',
              createdAt: '2026-12-24T08:00:00Z',
              labelNameList: ['needs input'],
              labelEventList: [],
              commentList: [],
            },
          ],
        },
      ],
    } as unknown as GitHubService;
    const service = new QueueService(gitHubService);
    const { waitingList } = await service.list('Europe/Kyiv');

    expect(waitingList).toEqual([
      {
        repository: { owner: 'owner', name: 'demo' },
        number: 2,
        title: '<b>title</b>',
        url: 'https://github.com/owner/demo/issues/2',
        waitingSince: '2026-12-24T08:00:00Z',
        reason: { code: 'QUESTION_TO_ANSWER' },
      },
    ]);
    expect(await service.list('Pacific/Kiritimati')).toMatchObject({ waitingList });
  });

  it('names every repository it checked, also one without merges, with the time of its data and its failure', async () => {
    const gitHubService = {
      getNow: () => new Date('2026-12-24T13:00:00Z'),
      fetchRepositoryList: async () => [
        {
          repository: { owner: 'owner', name: 'busy' },
          readAt: '2026-12-24T12:58:00Z',
          failure: null,
          humanLoginList: ['owner'],
          ...NOTHING_OPEN,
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
          ...NOTHING_OPEN,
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
