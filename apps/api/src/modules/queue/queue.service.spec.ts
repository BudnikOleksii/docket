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

const HEAD_SHA = '98b3f4cbbbeb24f8336597e57186ec8e37f265f7';
const prepareFile = (path: string) => ({
  path,
  status: 'modified',
  addedCount: 2,
  deletedCount: 1,
  lineCount: 3,
  patch: null,
});
const preparePull = (marker: string) => ({
  number: 5,
  title: 'title',
  url: 'https://github.com/owner/demo/pull/5',
  createdAt: '2026-12-24T08:00:00Z',
  labelNameList: ['needs human'],
  labelEventList: [],
  commentList: [
    {
      id: 1,
      authorLogin: 'owner',
      createdAt: '2026-12-24T10:00:00Z',
      body: `<!-- afk:role=code-reviewer agent=code-reviewer-1 kind=review ${marker} -->`,
    },
  ],
  authorLogin: 'owner',
  isDraft: false,
  isFromFork: false,
  branch: 'DOCKET-2/x',
  headSha: HEAD_SHA,
  headPushedAt: null,
  fileList: [prepareFile('scripts/afk/a.mjs'), prepareFile('docs/a.md')],
});
const STORY = {
  number: 2,
  title: 'story',
  url: 'https://github.com/owner/demo/issues/2',
  createdAt: '2026-12-24T08:00:00Z',
  labelNameList: [],
  labelEventList: [],
  commentList: [
    {
      id: 2,
      authorLogin: 'owner',
      createdAt: '2026-12-24T09:00:00Z',
      body: '<!-- afk:role=team-lead agent=team-lead-1 kind=deviation item=A2 of=x -->',
    },
  ],
};

const MERGED_PULL = {
  number: 7,
  title: 'merged',
  url: 'https://github.com/owner/demo/pull/7',
  body: '## Open\n- [ ] Right?',
  authorLogin: 'owner',
  mergedAt: '2026-12-24T11:00:00Z',
  headSha: HEAD_SHA,
  fileList: [
    { path: 'docs/specs/auth/spec.md', status: 'modified', lineCount: 1 },
    { path: 'src/a.ts', status: 'modified', lineCount: null },
  ],
  commentList: preparePull(`sha=${HEAD_SHA} verdict=pass`).commentList,
};

const prepareService = (marker = `sha=${HEAD_SHA} verdict=pass`) => {
  const fetchRepository = vi.fn(async ({ name }: { name: string }) =>
    name === 'demo'
      ? {
          repository: { owner: 'owner', name: 'demo' },
          readAt: '2026-12-24T12:55:00Z',
          failure: FAILURE,
          humanLoginList: ['owner'],
          ...NOTHING_OPEN,
          riskyPathList: ['scripts/afk/**'],
          branchPrefix: 'DOCKET-',
          pullRequestList: [MERGED_PULL],
          openPullRequestList: [preparePull(marker)],
          openIssueList: [STORY],
        }
      : undefined,
  );
  const gitHubService = {
    getNow: () => new Date('2026-12-24T13:00:00Z'),
    fetchRepository,
  } as unknown as GitHubService;

  return { fetchRepository, service: new QueueService(gitHubService) };
};
const KEY = { owner: 'owner', name: 'demo', number: '5' };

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

describe('one open pull request', () => {
  it('has the reason of the queue, its review and its risky files, from the window of the queue', async () => {
    const { fetchRepository, service } = prepareService();

    expect(await service.fetchPullRequest(KEY)).toMatchObject({
      repository: {
        owner: 'owner',
        name: 'demo',
        readAt: '2026-12-24T12:55:00Z',
        failure: FAILURE,
      },
      state: {
        kind: 'OPEN',
        pullRequest: { number: 5, headSha: HEAD_SHA },
        reason: { code: 'APPROVAL_NEEDED', riskyLineCount: 3 },
        headReview: { state: 'PASSED', createdAt: '2026-12-24T10:00:00Z' },
        riskyFileList: [{ path: 'scripts/afk/a.mjs' }],
      },
    });
    expect(fetchRepository).toHaveBeenCalledWith({
      owner: 'owner',
      name: 'demo',
      mergedSince: new Date('2026-12-16T13:00:00Z'),
    });
  });

  it.each([
    [`sha=${HEAD_SHA} verdict=pass story=4`, 'PASSED'],
    [`sha=${HEAD_SHA} verdict=changes`, 'CHANGES_REQUESTED'],
    [`sha=${HEAD_SHA} verdict=maybe`, 'NOT_READABLE'],
  ])('calls a review with "%s" %s', async (marker, state) => {
    const answer = await prepareService(marker).service.fetchPullRequest(KEY);

    expect(answer?.state?.headReview).toEqual({ state, createdAt: '2026-12-24T10:00:00Z' });
  });

  it.each([
    [`sha=${HEAD_SHA} verdict=pass`, 'NO_STORY', 'PASSED'],
    [`sha=${HEAD_SHA} verdict=pass story=4`, 'NOT_READABLE', 'PASSED'],
  ])('has what a review with "%s" says about the story: %s', async (marker, state, headState) => {
    const answer = await prepareService(marker).service.fetchPullRequest(KEY);

    expect(answer?.state).toMatchObject({
      headReview: { state: headState },
      storyReview: {
        state,
        url: 'https://github.com/owner/demo/pull/5#issuecomment-1',
        itemList: [],
      },
    });
  });

  it('has no review of an older commit, and reads the story for the reason', async () => {
    const { service } = prepareService('sha=old verdict=pass');
    const answer = await service.fetchPullRequest(KEY);

    expect(answer?.state).toMatchObject({
      headReview: null,
      storyReview: { state: 'NO_REVIEW', url: null, itemList: [] },
      reason: { code: 'AGENT_STOPPED', itemIdList: ['A2'] },
    });
  });

  it.each(['2', '05', '5.0', 'abc', ''])('has no state for the number "%s"', async (number) => {
    expect(await prepareService().service.fetchPullRequest({ ...KEY, number })).toMatchObject({
      repository: { name: 'demo' },
      state: undefined,
    });
  });

  it('is nothing in a repository that Docket does not read', async () => {
    const { service } = prepareService();

    expect(await service.fetchPullRequest({ ...KEY, name: 'other' })).toBeUndefined();
  });
});

describe('one merged pull request', () => {
  it('has the reasons of the queue with what they count, and the review of the merged commit', async () => {
    const answer = await prepareService().service.fetchPullRequest({ ...KEY, number: '7' });

    expect(answer).toEqual({
      repository: {
        owner: 'owner',
        name: 'demo',
        readAt: '2026-12-24T12:55:00Z',
        failure: FAILURE,
      },
      state: {
        kind: 'MERGED',
        pullRequest: MERGED_PULL,
        reasonList: [
          { code: 'QUESTION_NOT_ANSWERED', questionCount: 1, firstQuestion: 'Right?' },
          { code: 'USER_CAN_NOTICE', capabilityList: ['auth'] },
        ],
        questionList: [{ text: 'Right?', heading: 'Open' }],
        changedSpecList: [{ capability: 'auth', path: 'docs/specs/auth/spec.md' }],
        headReview: { state: 'PASSED', createdAt: '2026-12-24T10:00:00Z' },
        storyReview: {
          state: 'NO_STORY',
          url: 'https://github.com/owner/demo/pull/7#issuecomment-1',
          itemList: [],
        },
      },
    });
  });
});
