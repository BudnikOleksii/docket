import { describe, expect, it, vi } from 'vitest';

import type { GitHubService } from '../github/github.service';
import type { SeenService } from '../seen/seen.service';

import { QueueService } from './queue.service';

// SHA-256 of `Right?`.
const RIGHT_KEY = 'f8745aeeb34dfb4c40614faa8d555801d4714199f4041e4eca72702d2dfaeb49';
const prepareSeenService = (markList: object[] = [], issueList: object[] = []) => {
  const findMarkList = vi.fn(async () => markList);
  const findIssueList = vi.fn(async () => issueList);

  return {
    findMarkList,
    findIssueList,
    seenService: { findMarkList, findIssueList } as unknown as SeenService,
  };
};
const { seenService: NO_MARKS } = prepareSeenService();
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
  mergeCommitSha: null,
  fileList: [
    { path: 'docs/specs/auth/spec.md', status: 'modified', lineCount: 1 },
    { path: 'src/a.ts', status: 'modified', lineCount: null },
  ],
  commentList: preparePull(`sha=${HEAD_SHA} verdict=pass`).commentList,
};

const prepareService = (
  marker = `sha=${HEAD_SHA} verdict=pass`,
  { findMarkList, findIssueList, seenService } = prepareSeenService(),
) => {
  const findRepository = async ({ name }: { name: string }) =>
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
      : undefined;
  const fetchRepository = vi.fn(findRepository);
  const findStoredRepository = vi.fn(findRepository);
  const gitHubService = {
    getNow: () => new Date('2026-12-24T13:00:00Z'),
    fetchRepository,
    findStoredRepository,
  } as unknown as GitHubService;

  return {
    fetchRepository,
    findStoredRepository,
    findIssueList,
    findMarkList,
    service: new QueueService(gitHubService, seenService),
  };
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

    const answer = await new QueueService(gitHubService, NO_MARKS).list('Europe/Kyiv');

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
    const service = new QueueService(gitHubService, NO_MARKS);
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

    const { repositoryList, dayList } = await new QueueService(gitHubService, NO_MARKS).list(
      'Europe/Kyiv',
    );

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

    expect(await service.fetchItem(KEY)).toMatchObject({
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
    const answer = await prepareService(marker).service.fetchItem(KEY);

    expect(answer?.state).toHaveProperty('headReview', {
      state,
      createdAt: '2026-12-24T10:00:00Z',
    });
  });

  it.each([
    [`sha=${HEAD_SHA} verdict=pass`, 'NO_STORY', 'PASSED'],
    [`sha=${HEAD_SHA} verdict=pass story=4`, 'NOT_READABLE', 'PASSED'],
  ])('has what a review with "%s" says about the story: %s', async (marker, state, headState) => {
    const answer = await prepareService(marker).service.fetchItem(KEY);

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
    const answer = await service.fetchItem(KEY);

    expect(answer?.state).toMatchObject({
      headReview: null,
      storyReview: { state: 'NO_REVIEW', url: null, itemList: [] },
      reason: { code: 'AGENT_STOPPED', itemIdList: ['A2'] },
    });
  });

  it.each(['3', '02', '05', '5.0', 'abc', ''])(
    'has no state for the number "%s"',
    async (number) => {
      expect(await prepareService().service.fetchItem({ ...KEY, number })).toMatchObject({
        repository: { name: 'demo' },
        state: undefined,
      });
    },
  );

  it('is nothing in a repository that Docket does not read', async () => {
    const { service } = prepareService();

    expect(await service.fetchItem({ ...KEY, name: 'other' })).toBeUndefined();
  });
});

describe('one merged pull request', () => {
  it('has the reasons of the queue with what they count, and the review of the merged commit', async () => {
    const answer = await prepareService().service.fetchItem({ ...KEY, number: '7' });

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
          {
            code: 'QUESTION_NOT_ANSWERED',
            questionCount: 1,
            tickedCount: 0,
            firstQuestion: 'Right?',
          },
          { code: 'USER_CAN_NOTICE', capabilityList: ['auth'] },
        ],
        questionList: [
          { text: 'Right?', heading: 'Open', key: RIGHT_KEY, isTicked: false, issueNumber: null },
        ],
        issueNumber: null,
        isSeen: false,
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

  it('has its marks and no others', async () => {
    const mark = { owner: 'owner', name: 'demo', number: 7, itemKey: RIGHT_KEY };
    const { findMarkList, service } = prepareService(
      undefined,
      prepareSeenService([mark, { ...mark, number: 8, itemKey: 'row' }]),
    );

    expect(await service.fetchItem({ ...KEY, number: '7' })).toMatchObject({
      state: {
        reasonList: [{ questionCount: 1, tickedCount: 1 }, { code: 'USER_CAN_NOTICE' }],
        questionList: [{ key: RIGHT_KEY, isTicked: true }],
        isSeen: true,
      },
    });
    expect(findMarkList).toHaveBeenCalledWith([{ owner: 'owner', name: 'demo' }]);
  });
});

describe('the issues of a merged pull request', () => {
  const ROW_ISSUE = { itemKey: 'row', issueNumber: 12 };

  it('stand at their question and at the row, also when the row got a question later', async () => {
    const { findIssueList, service } = prepareService(
      undefined,
      prepareSeenService([], [ROW_ISSUE, { itemKey: 'gone', issueNumber: 13 }]),
    );

    expect(await service.fetchItem({ ...KEY, number: '7' })).toMatchObject({
      state: { issueNumber: 12, questionList: [{ issueNumber: null }], isSeen: false },
    });
    expect(findIssueList).toHaveBeenCalledWith({ owner: 'owner', name: 'demo', number: 7 });
  });

  it('do not make a question ticked by themselves', async () => {
    const { service } = prepareService(
      undefined,
      prepareSeenService([], [{ itemKey: RIGHT_KEY, issueNumber: 14 }]),
    );

    expect(await service.fetchItem({ ...KEY, number: '7' })).toMatchObject({
      state: { issueNumber: null, questionList: [{ issueNumber: 14, isTicked: false }] },
    });
  });
});

describe('the marks', () => {
  it('make a row of the queue quiet', async () => {
    const { findMarkList, seenService } = prepareSeenService([
      { owner: 'owner', name: 'demo', number: 7, itemKey: RIGHT_KEY },
    ]);
    const gitHubService = {
      getNow: () => new Date('2026-12-24T13:00:00Z'),
      fetchRepositoryList: async () => [
        {
          repository: { owner: 'Owner', name: 'demo' },
          humanLoginList: ['owner'],
          ...NOTHING_OPEN,
          pullRequestList: [MERGED_PULL],
        },
      ],
    } as unknown as GitHubService;

    expect(await new QueueService(gitHubService, seenService).list('UTC')).toMatchObject({
      dayList: [{ mergedCount: 1, rowList: [], quietList: [{ number: 7, isSeen: true }] }],
    });
    expect(findMarkList).toHaveBeenCalledWith([{ owner: 'Owner', name: 'demo' }]);
  });
});

describe('a stored item', () => {
  it.each(['5', '7', '2'])('is #%s as it is on its page, without a reading', async (number) => {
    const { fetchRepository, findStoredRepository, service } = prepareService();
    const answer = await service.findStoredItem({ ...KEY, number });

    expect(fetchRepository).not.toHaveBeenCalled();
    expect(findStoredRepository).toHaveBeenCalledWith({
      owner: 'owner',
      name: 'demo',
      mergedSince: new Date('2026-12-16T13:00:00Z'),
    });
    expect(answer?.state).toBeDefined();
    expect(answer).toEqual(await service.fetchItem({ ...KEY, number }));
  });

  it('is nothing in a repository that Docket does not read', async () => {
    expect(
      await prepareService().service.findStoredItem({ ...KEY, name: 'other' }),
    ).toBeUndefined();
  });
});

const ISSUE_URL = 'https://github.com/owner/demo/issues/2';
const PULL_URL = 'https://github.com/owner/demo/pull/5';
const formatTime = (time: string): string => `2026-12-24T${time}:00Z`;
const prepareComment = (time: string, entries: string, text: string) => ({
  id: Number(time.replace(':', '')),
  authorLogin: 'owner',
  createdAt: formatTime(time),
  body: `<!-- afk:role=team-lead agent=team-lead-1 ${entries} -->\n${text}`,
});
const prepareLabelled = (labelName: string, commentList: object[]) => ({
  labelNameList: [labelName],
  labelEventList: [{ labelName, actorLogin: 'owner', createdAt: formatTime('11:00') }],
  commentList,
});
const PULL = { ...preparePull(''), labelNameList: [], commentList: [], title: 'pull' };

const fetchState = async ({
  issue = {},
  pullList = [],
  number = '2',
}: {
  issue?: object;
  pullList?: object[];
  number?: string;
}) => {
  const gitHubService = {
    getNow: () => new Date('2026-12-24T13:00:00Z'),
    fetchRepository: async () => ({
      repository: { owner: 'owner', name: 'demo' },
      readAt: null,
      failure: null,
      humanLoginList: ['owner'],
      ...NOTHING_OPEN,
      branchPrefix: 'DOCKET-',
      pullRequestList: [],
      openPullRequestList: pullList,
      openIssueList: [{ ...STORY, body: null, commentList: [], ...issue }],
    }),
  } as unknown as GitHubService;
  const answer = await new QueueService(gitHubService, NO_MARKS).fetchItem({ ...KEY, number });

  return answer?.state;
};

describe('one open issue', () => {
  it('has its reason, its deviations, the report and its newest pull request', async () => {
    const issue = {
      body: '## Behaviour\n1. abc',
      ...prepareLabelled('needs human', [
        prepareComment('10:00', 'kind=deviation item=B1 of=ba7816bf8f01', 'Why.'),
        prepareComment('10:30', 'kind=report', 'It stopped. More.'),
      ]),
    };

    expect(
      await fetchState({ issue, pullList: [{ ...PULL, number: 8 }, { ...PULL, number: 9 }, PULL] }),
    ).toEqual({
      kind: 'OPEN_ISSUE',
      issue: expect.objectContaining({ number: 2, title: 'story' }),
      reason: { code: 'AGENT_STOPPED', itemIdList: ['B1'], reportSentence: 'It stopped.' },
      waitingSince: formatTime('11:00'),
      pullRequest: { number: 9, title: 'pull' },
      deviationList: [{ id: 'B1', text: 'abc', reason: 'Why.' }],
      agentComment: {
        text: 'It stopped. More.',
        createdAt: formatTime('10:30'),
        url: `${ISSUE_URL}#issuecomment-1030`,
      },
    });
  });

  it('has nothing of it when it does not wait and has no pull request', async () => {
    expect(await fetchState({ pullList: [{ ...PULL, branch: 'DOCKET-22/x' }] })).toMatchObject({
      kind: 'OPEN_ISSUE',
      reason: null,
      waitingSince: null,
      pullRequest: null,
      deviationList: [],
      agentComment: null,
    });
  });

  it('has the last comment of an agent before the label of a question', async () => {
    const issue = prepareLabelled('needs input', [
      prepareComment('10:00', 'kind=status', 'Old.'),
      prepareComment('10:30', 'kind=status', 'Which one?'),
      prepareComment('11:30', 'kind=status', 'Later.'),
    ]);

    expect(await fetchState({ issue })).toMatchObject({
      reason: { code: 'QUESTION_TO_ANSWER' },
      waitingSince: formatTime('11:00'),
      agentComment: { text: 'Which one?', url: `${ISSUE_URL}#issuecomment-1030` },
    });
  });

  it.each([
    { labelName: 'needs human', code: 'AGENT_STOPPED' },
    { labelName: 'needs input', code: 'QUESTION_TO_ANSWER' },
  ])('says that there is no comment of an agent with "$labelName"', async ({ labelName, code }) => {
    const comment = prepareComment('10:00', 'kind=report', 'Text.');
    const issue = prepareLabelled(labelName, [
      { ...comment, body: 'Of the owner.' },
      { ...comment, authorLogin: 'stranger' },
    ]);

    expect(await fetchState({ issue })).toMatchObject({ reason: { code }, agentComment: null });
  });
});

describe('the comment of an agent for an open pull request', () => {
  it.each([
    {
      name: 'its own comment, also when the story has a newer one',
      own: '10:00',
      story: '10:30',
      url: `${PULL_URL}#issuecomment-1000`,
    },
    {
      name: 'the one of the story when its own is after the label',
      own: '11:30',
      story: '10:30',
      url: `${ISSUE_URL}#issuecomment-1030`,
    },
    { name: 'none when both are after the label', own: '11:30', story: '11:40', url: undefined },
  ])('with a question is $name', async ({ own, story, url }) => {
    const state = await fetchState({
      number: '5',
      issue: { commentList: [prepareComment(story, 'kind=status', 'Of the story.')] },
      pullList: [
        {
          ...PULL,
          ...prepareLabelled('needs input', [prepareComment(own, 'kind=status', 'Its own.')]),
        },
      ],
    });

    expect(state).toMatchObject({
      kind: 'OPEN',
      reason: { code: 'QUESTION_TO_ANSWER' },
      agentComment: url === undefined ? null : { url },
    });
  });

  it.each([
    { own: '10:30', story: '10:00', url: `${PULL_URL}#issuecomment-1030` },
    { own: '10:00', story: '10:30', url: `${ISSUE_URL}#issuecomment-1030` },
  ])('when it is stopped is the newer report, $url', async ({ own, story, url }) => {
    const state = await fetchState({
      number: '5',
      issue: { commentList: [prepareComment(story, 'kind=report', 'Of the story.')] },
      pullList: [
        {
          ...PULL,
          ...prepareLabelled('needs human', [prepareComment(own, 'kind=report', 'Its own.')]),
        },
      ],
    });

    expect(state).toMatchObject({ reason: { code: 'AGENT_STOPPED' }, agentComment: { url } });
  });

  it('is none without a reason', async () => {
    const commentList = [prepareComment('10:00', 'kind=report', 'Text.')];

    expect(await fetchState({ number: '5', pullList: [{ ...PULL, commentList }] })).toMatchObject({
      kind: 'OPEN',
      reason: null,
      agentComment: null,
    });
  });
});
