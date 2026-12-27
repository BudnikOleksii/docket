import { describe, expect, it } from 'vitest';

import type {
  DiffFile,
  LabelEvent,
  OpenIssue,
  OpenPullRequest,
  PullRequestComment,
  RepositoryItems,
} from './queue-input.types';

import { prepareWaitingList } from './waiting-list';

const HEAD_SHA = '98b3f4cbbbeb24f8336597e57186ec8e37f265f7';
const OLD_SHA = '9af65c453c1fc78398359d525e5137d1abd23091';
const CREATED_AT = '2026-12-24T08:00:00Z';
const TIME_PATTERN = /^.*T(?<time>\d\d:\d\d).*$/u;
const UNKNOWN_VERSION = 2;
const OUTSIDER = 'stranger';

const formatTime = (time: string): string => `2026-12-24T${time}:00Z`;

const prepareComment = (time: string, body: string): PullRequestComment => ({
  id: Number(time.replace(':', '')),
  authorLogin: 'owner',
  createdAt: formatTime(time),
  body,
});

const convertToForeign = (comment: PullRequestComment): PullRequestComment => ({
  ...comment,
  authorLogin: OUTSIDER,
});

const prepareAgentComment = (time: string, entries: string, text = 'Text.'): PullRequestComment =>
  prepareComment(time, `<!-- afk:role=team-lead agent=team-lead-1 ${entries} -->\n${text}`);

const prepareReview = (time: string, entries: string, text = 'Text.'): PullRequestComment =>
  prepareAgentComment(
    time,
    entries.includes('sha=') ? `kind=review ${entries}` : `kind=review sha=${HEAD_SHA} ${entries}`,
    text,
  );

const prepareData = (statusById: Record<string, string>, version = 1): string =>
  `<!-- afk-data:${JSON.stringify({
    version,
    story: 4,
    requirementVersion: 'x',
    itemList: Object.entries(statusById).map(([id, status]) => ({
      id,
      status,
      evidenceList: [],
      testList: [],
      text: 'text',
    })),
    mustFixList: [],
  })} -->`;

const prepareLabelEvent = (time: string, labelName: string, actorLogin = 'owner'): LabelEvent => ({
  labelName,
  actorLogin,
  createdAt: formatTime(time),
});

const prepareIssue = (issue: Partial<OpenIssue> = {}): OpenIssue => ({
  number: 4,
  title: 'A story',
  url: 'https://github.com/owner/demo/issues/4',
  body: null,
  createdAt: CREATED_AT,
  labelNameList: [],
  labelEventList: [],
  commentList: [],
  ...issue,
});

const prepareFile = (path: string): DiffFile => ({
  path,
  status: 'modified',
  addedCount: 2,
  deletedCount: 1,
  lineCount: 3,
  patch: null,
});

/** It has a passed review of its head commit from 10:00 and no risky file. */
const preparePull = (pull: Partial<OpenPullRequest> = {}): OpenPullRequest => ({
  number: 5,
  title: 'feat: a change',
  url: 'https://github.com/owner/demo/pull/5',
  body: null,
  createdAt: CREATED_AT,
  labelNameList: [],
  labelEventList: [],
  commentList: [prepareReview('10:00', 'verdict=pass')],
  authorLogin: 'Owner',
  isDraft: false,
  isFromFork: false,
  branch: 'DOCKET-4/a-story',
  headSha: HEAD_SHA,
  headPushedAt: formatTime('09:00'),
  fileList: [prepareFile('src/index.ts')],
  ...pull,
});

const RISKY_FILE_LIST = [prepareFile('scripts/afk/a.mjs')];

const prepareRiskyPull = (pull: Partial<OpenPullRequest> = {}): OpenPullRequest =>
  preparePull({ fileList: RISKY_FILE_LIST, ...pull });

const prepareStopped = <T extends object>(item: T, time = '11:00') => ({
  labelNameList: ['needs human'],
  labelEventList: [prepareLabelEvent(time, 'needs human')],
  ...item,
});

const prepareAsked = <T extends object>(item: T, time = '12:00') => ({
  labelNameList: ['needs input'],
  labelEventList: [prepareLabelEvent(time, 'needs input')],
  ...item,
});

const prepareRepository = (repository: Partial<RepositoryItems> = {}): RepositoryItems => ({
  repository: { owner: 'owner', name: 'demo' },
  readAt: formatTime('13:00'),
  failure: null,
  humanLoginList: ['owner'],
  labelNames: { approved: 'approved', needsHuman: 'needs human', needsInput: 'needs input' },
  riskyPathList: ['scripts/afk/**'],
  branchPrefix: 'DOCKET-',
  pullRequestList: [],
  openPullRequestList: [],
  openIssueList: [],
  ...repository,
});

const list = (repository: Partial<RepositoryItems>) =>
  prepareWaitingList([prepareRepository(repository)]);

const listPull = (...openPullRequestList: OpenPullRequest[]) => list({ openPullRequestList });

const listIssue = (...openIssueList: OpenIssue[]) => list({ openIssueList });

const summarize = (waitingList: ReturnType<typeof list>): string[] =>
  waitingList.map(
    ({ number, reason, waitingSince }) =>
      `${number} ${reason.code} ${waitingSince.replace(TIME_PATTERN, '$<time>')}`,
  );

const summarizePull = (pull: OpenPullRequest): string[] => summarize(listPull(pull));

const summarizeIssue = (...issueList: OpenIssue[]): string[] => summarize(listIssue(...issueList));

const prepareStoppedIssue = (issue: Partial<OpenIssue> = {}, time?: string): OpenIssue =>
  prepareIssue(prepareStopped(issue, time));

const prepareAskedIssue = (issue: Partial<OpenIssue> = {}): OpenIssue =>
  prepareIssue(prepareAsked(issue));

describe('approval needed', () => {
  it('waits since the review, with what is risky', () => {
    expect(listPull(prepareRiskyPull())).toEqual([
      {
        repository: { owner: 'owner', name: 'demo' },
        number: 5,
        title: 'feat: a change',
        url: 'https://github.com/owner/demo/pull/5',
        waitingSince: formatTime('10:00'),
        reason: {
          code: 'APPROVAL_NEEDED',
          riskyLineCount: 3,
          riskyKindList: ['AGENT_RULES'],
          riskyDirectoryList: [],
        },
      },
    ]);
  });

  it('is needed for a file that moved out of a risky path', () => {
    const fileList = [
      { ...prepareFile('docs/a.mjs'), previousPath: 'scripts/afk/a.mjs', status: 'renamed' },
    ];

    expect(summarizePull(preparePull({ fileList }))).toEqual(['5 APPROVAL_NEEDED 10:00']);
  });

  it('is needed when the data of a passed review cannot be read', () => {
    const commentList = [
      prepareReview('10:00', 'verdict=pass story=4', prepareData({}, UNKNOWN_VERSION)),
    ];

    expect(summarizePull(prepareRiskyPull({ commentList }))).toEqual(['5 APPROVAL_NEEDED 10:00']);
  });

  it.each<[string, Partial<OpenPullRequest>]>([
    ['a draft', { isDraft: true }],
    ['a pull request of another login', { authorLogin: OUTSIDER }],
    ['a pull request without an author', { authorLogin: null }],
    ['a fork', { isFromFork: true }],
    ['one without a review', { commentList: [] }],
    [
      'one with a passed earlier commit',
      { commentList: [prepareReview('10:00', `sha=${OLD_SHA} verdict=pass`)] },
    ],
    [
      'one with a later review that asks for changes',
      {
        commentList: [
          prepareReview('10:30', 'verdict=changes'),
          prepareReview('10:00', 'verdict=pass'),
        ],
      },
    ],
    [
      'one that only a stranger passed',
      { commentList: [convertToForeign(prepareReview('10:00', 'verdict=pass'))] },
    ],
    ['one without a risky file', { fileList: preparePull().fileList }],
  ])('is not needed for %s', (_name, pull) => {
    expect(listPull(prepareRiskyPull(pull))).toEqual([]);
  });
});

describe('the label approved', () => {
  const prepareApproved = (pull: Partial<OpenPullRequest> = {}) =>
    prepareRiskyPull({
      labelNameList: ['approved'],
      labelEventList: [prepareLabelEvent('12:30', 'approved')],
      headPushedAt: formatTime('12:00'),
      ...pull,
    });

  it('is valid when the owner set it after the push', () => {
    expect(listPull(prepareApproved())).toEqual([]);
  });

  it.each<[string, Partial<OpenPullRequest>]>([
    ['was set before the push', { headPushedAt: formatTime('12:40') }],
    ['was set in the second of the push', { headPushedAt: formatTime('12:30') }],
    [
      'was last set by a stranger',
      {
        labelEventList: [
          prepareLabelEvent('12:40', 'approved', OUTSIDER),
          prepareLabelEvent('12:30', 'approved'),
        ],
      },
    ],
    ['has no event', { labelEventList: [] }],
    ['has a push that is not known', { headPushedAt: null }],
    ['was taken off again', { labelNameList: [] }],
  ])('is not valid when it %s', (_name, pull) => {
    expect(summarizePull(prepareApproved(pull))).toEqual(['5 APPROVAL_NEEDED 10:00']);
  });
});

describe('deviation to accept', () => {
  const WAITING_REVIEW = 'verdict=changes wait=human story=4';

  it('waits since the review, with the deviated behaviours only', () => {
    const data = prepareData({ B1: 'done', B2: 'deviated', A1: 'deviated' });
    const commentList = [prepareReview('10:00', WAITING_REVIEW, data)];

    expect(listPull(preparePull({ commentList }))).toMatchObject([
      {
        waitingSince: formatTime('10:00'),
        reason: { code: 'DEVIATION_TO_ACCEPT', itemIdList: ['B2'] },
      },
    ]);
  });

  it('is over with a newer review that does not wait', () => {
    const commentList = [
      prepareReview('10:00', WAITING_REVIEW, prepareData({ B2: 'deviated' })),
      prepareReview('11:00', 'verdict=changes story=4', prepareData({ B2: 'missing' })),
    ];

    expect(listPull(preparePull({ commentList }))).toEqual([]);
  });

  it('stays without ids when the data cannot be read', () => {
    const commentList = [
      prepareReview('10:00', WAITING_REVIEW, prepareData({ B2: 'deviated' }, UNKNOWN_VERSION)),
    ];

    expect(listPull(preparePull({ commentList }))).toMatchObject([
      { reason: { code: 'DEVIATION_TO_ACCEPT', itemIdList: [] } },
    ]);
  });
});

describe('agent stopped', () => {
  const REPORT = 'kind=report';

  it('carries the open deviations and the first sentence of the last report', () => {
    const issue = prepareIssue(
      prepareStopped({
        commentList: [
          prepareAgentComment('10:30', REPORT, '## Later\n\nThis story\nwaits. And more.'),
          prepareAgentComment('10:00', REPORT, 'An old one.'),
          prepareAgentComment('10:10', 'kind=deviation item=A2 of=abc'),
          prepareAgentComment('10:20', 'kind=deviation item=B1 of=abc'),
          prepareAgentComment('10:25', 'kind=deviation item=A2 of=def'),
        ],
      }),
    );

    expect(listIssue(issue)).toMatchObject([
      {
        number: 4,
        waitingSince: formatTime('11:00'),
        reason: {
          code: 'AGENT_STOPPED',
          itemIdList: ['A2', 'B1'],
          reportSentence: 'This story waits.',
        },
      },
    ]);
  });

  it.each(['on the story', 'on its pull request'])(
    'leaves out a deviation that the owner answered %s',
    (place) => {
      const answer = prepareComment('10:10', 'Fine.');
      const issue = prepareIssue(
        prepareStopped({
          commentList: [
            prepareAgentComment('10:00', 'kind=deviation item=A2 of=abc'),
            ...(place === 'on the story' ? [answer] : []),
            prepareAgentComment('10:20', 'kind=deviation item=B1 of=abc'),
          ],
        }),
      );
      const pull = preparePull({ commentList: place === 'on the story' ? [] : [answer] });

      expect(list({ openIssueList: [issue], openPullRequestList: [pull] })).toMatchObject([
        { number: 4, reason: { itemIdList: ['B1'] } },
      ]);
    },
  );

  it('does not take a broken marker for an answer', () => {
    const issue = prepareIssue(
      prepareStopped({
        commentList: [
          prepareAgentComment('10:00', 'kind=deviation item=A2 of=abc'),
          prepareComment('10:10', '<!-- afk:kind=new'),
        ],
      }),
    );

    expect(listIssue(issue)).toMatchObject([{ reason: { itemIdList: ['A2'] } }]);
  });

  it('has no ids and no sentence without a deviation and a report', () => {
    const foreignReport = prepareAgentComment('10:10', REPORT, 'I am an agent.');
    const foreignDeviation = prepareAgentComment('10:20', 'kind=deviation item=A2 of=abc');
    const commentList = [
      prepareAgentComment('10:00', `${REPORT} at=2026-12-24T12:36:57.119Z`, 'Claimed by me.'),
      convertToForeign(foreignReport),
      convertToForeign(foreignDeviation),
    ];

    expect(listIssue(prepareStoppedIssue({ commentList }))).toMatchObject([
      { reason: { code: 'AGENT_STOPPED', itemIdList: [], reportSentence: null } },
    ]);
  });

  it('reads the story of a stopped pull request', () => {
    const issue = prepareIssue({
      commentList: [
        prepareAgentComment('10:00', 'kind=deviation item=A1 of=abc'),
        prepareAgentComment('10:10', REPORT, 'From the story.'),
      ],
    });

    const pull = preparePull(prepareStopped({}));

    expect(list({ openIssueList: [issue], openPullRequestList: [pull] })).toMatchObject([
      { number: 5, reason: { itemIdList: ['A1'], reportSentence: 'From the story.' } },
    ]);
  });

  it('counts from the last time the label was set, or from the creation without an event', () => {
    const labelEventList = [
      prepareLabelEvent('11:30', 'needs human'),
      prepareLabelEvent('11:00', 'needs human'),
      prepareLabelEvent('11:40', 'ready'),
    ];

    expect(
      summarizeIssue(
        prepareStoppedIssue({ labelEventList }),
        prepareStoppedIssue({ number: 6, labelEventList: [] }),
      ),
    ).toEqual(['6 AGENT_STOPPED 08:00', '4 AGENT_STOPPED 11:30']);
  });

  it('is not the reason of a pull request that needs approval', () => {
    const stoppedPull = prepareRiskyPull(prepareStopped({}));

    expect(summarizePull(stoppedPull)).toEqual(['5 APPROVAL_NEEDED 10:00']);
  });

  it.each([
    { name: 'a newer one of the owner', time: '12:30', expected: [] },
    { name: 'an older one', time: '12:05', expected: ['5 AGENT_STOPPED 12:10'] },
    { name: 'one of the same time', time: '12:10', expected: ['5 AGENT_STOPPED 12:10'] },
    {
      name: 'a newer one that is older than the push',
      time: '12:30',
      pull: { headPushedAt: formatTime('12:40'), commentList: [] },
      expected: ['5 AGENT_STOPPED 12:10'],
    },
    {
      name: 'a newer one of another login',
      time: '12:30',
      actorLogin: OUTSIDER,
      pull: { commentList: [] },
      expected: ['5 AGENT_STOPPED 12:10'],
    },
  ])('looks at the label approved: $name', ({ time, actorLogin, pull = {}, expected }) => {
    const approvedPull = prepareRiskyPull({
      labelNameList: ['needs human', 'approved'],
      labelEventList: [
        prepareLabelEvent('12:10', 'needs human'),
        prepareLabelEvent(time, 'approved', actorLogin),
      ],
      ...pull,
    });

    expect(summarizePull(approvedPull)).toEqual(expected);
  });

  it('stays after an approval when nobody knows since when the agent waits', () => {
    const approvedPull = prepareRiskyPull({
      labelNameList: ['needs human', 'approved'],
      labelEventList: [prepareLabelEvent('12:30', 'approved')],
    });

    expect(summarizePull(approvedPull)).toEqual(['5 AGENT_STOPPED 08:00']);
  });
});

describe('question to answer', () => {
  it('waits while the owner has not written after the label', () => {
    const commentList = [
      prepareComment('11:00', 'Before.'),
      prepareAgentComment('12:30', 'kind=status'),
      convertToForeign(prepareComment('12:40', 'Me too.')),
    ];

    expect(listIssue(prepareAskedIssue({ commentList }))).toMatchObject([
      { waitingSince: formatTime('12:00'), reason: { code: 'QUESTION_TO_ANSWER' } },
    ]);
  });

  it('is over with an answer', () => {
    const commentList = [prepareComment('12:30', 'Yes.')];

    const pull = preparePull(prepareAsked({ commentList }));

    expect(listPull(pull)).toEqual([]);
  });

  it('is open again when the label was set again', () => {
    const issue = prepareIssue(
      prepareAsked({
        commentList: [prepareComment('12:30', 'Yes.')],
        labelEventList: [
          prepareLabelEvent('12:00', 'needs input'),
          prepareLabelEvent('13:00', 'needs input'),
        ],
      }),
    );

    expect(summarizeIssue(issue)).toEqual(['4 QUESTION_TO_ANSWER 13:00']);
  });

  it('counts as not answered without a label event', () => {
    const issue = prepareIssue(
      prepareAsked({ commentList: [prepareComment('12:30', 'Yes.')], labelEventList: [] }),
    );

    expect(summarizeIssue(issue)).toEqual(['4 QUESTION_TO_ANSWER 08:00']);
  });
});

describe('a story and its pull request', () => {
  const STOPPED_ISSUE = prepareStoppedIssue({});

  it.each<[string, OpenPullRequest, unknown[]]>([
    ['the pull request with the earlier reason', prepareRiskyPull(), ['5 APPROVAL_NEEDED 10:00']],
    ['the issue with the earlier reason', preparePull(prepareAsked({})), ['4 AGENT_STOPPED 11:00']],
    [
      'the issue when the reasons are the same',
      preparePull(prepareStopped({}, '10:30')),
      ['4 AGENT_STOPPED 11:00'],
    ],
  ])('give one card: %s', (_name, pull, expected) => {
    expect(
      summarize(list({ openIssueList: [STOPPED_ISSUE], openPullRequestList: [pull] })),
    ).toEqual(expected);
  });

  it('keep both pull requests of one story', () => {
    const waitingList = list({
      openIssueList: [STOPPED_ISSUE],
      openPullRequestList: [prepareRiskyPull(), prepareRiskyPull({ number: 6 })],
    });

    expect(summarize(waitingList)).toEqual(['5 APPROVAL_NEEDED 10:00', '6 APPROVAL_NEEDED 10:00']);
  });

  it.each<[string, Partial<OpenPullRequest>, Partial<RepositoryItems>]>([
    ['of a longer number', { branch: 'DOCKET-40/x' }, {}],
    ['without the prefix of the config', {}, { branchPrefix: 'TOOLS-' }],
    ['when the config has no prefix', {}, { branchPrefix: null }],
  ])('are two cards with a branch %s', (_name, pull, repository) => {
    const waitingList = list({
      openIssueList: [STOPPED_ISSUE],
      openPullRequestList: [prepareRiskyPull(pull)],
      ...repository,
    });

    expect(summarize(waitingList)).toEqual(['5 APPROVAL_NEEDED 10:00', '4 AGENT_STOPPED 11:00']);
  });

  it('are two cards when the branch is in a fork', () => {
    const pull = preparePull(prepareStopped({ isFromFork: true }, '10:30'));

    expect(
      summarize(list({ openIssueList: [STOPPED_ISSUE], openPullRequestList: [pull] })),
    ).toEqual(['5 AGENT_STOPPED 10:30', '4 AGENT_STOPPED 11:00']);
  });
});

describe('an answered pull request', () => {
  const ANSWER = prepareComment('12:30', 'Please rename it.');
  const PASS = prepareReview('12:17', 'verdict=pass');
  const WAITING_REVIEW = prepareReview(
    '12:17',
    'verdict=changes wait=human story=4',
    prepareData({ B2: 'deviated' }),
  );

  const prepareAnswered = (...commentList: PullRequestComment[]): OpenPullRequest =>
    prepareRiskyPull({ commentList: [PASS, ...commentList] });

  it('does not wait until the reviewer has answered', () => {
    const nextReview = prepareReview('12:50', 'verdict=pass');

    expect(summarizePull(prepareAnswered(ANSWER))).toEqual([]);
    expect(summarizePull(prepareAnswered(nextReview, ANSWER))).toEqual(['5 APPROVAL_NEEDED 12:50']);
  });

  it.each([
    { code: 'DEVIATION_TO_ACCEPT', pull: preparePull({ commentList: [WAITING_REVIEW] }) },
    { code: 'AGENT_STOPPED', pull: preparePull(prepareStopped({}, '12:17')) },
    { code: 'QUESTION_TO_ANSWER', pull: preparePull(prepareAsked({}, '12:17')) },
  ])('waits again with $code after a marked comment', ({ code, pull }) => {
    const commentList = [...pull.commentList, ANSWER];
    const agentComment = prepareAgentComment('12:40', 'kind=status');
    const expected = code === 'QUESTION_TO_ANSWER' ? [] : [`5 ${code} 12:17`];

    expect(summarizePull(pull)).toEqual([`5 ${code} 12:17`]);
    expect(summarizePull({ ...pull, commentList })).toEqual([]);
    // A question stays answered, as for the scripts of afk.
    expect(summarizePull({ ...pull, commentList: [...commentList, agentComment] })).toEqual(
      expected,
    );
  });

  it('waits again when the reason has a newer time', () => {
    const pull = preparePull(prepareStopped({ commentList: [ANSWER] }, '12:45'));

    expect(summarizePull(pull)).toEqual(['5 AGENT_STOPPED 12:45']);
  });

  it('is not one with a comment that does not count', () => {
    const early = prepareComment('12:10', 'Please rename it.');
    const openPullRequestList = [
      { ...prepareAnswered(early), number: 1, branch: 'x' },
      { ...prepareAnswered(convertToForeign(ANSWER)), number: 2, branch: 'y' },
      prepareAnswered(),
    ];
    const openIssueList = [prepareIssue({ commentList: [ANSWER] })];

    expect(summarize(list({ openPullRequestList, openIssueList }))).toEqual([
      '1 APPROVAL_NEEDED 12:17',
      '2 APPROVAL_NEEDED 12:17',
      '5 APPROVAL_NEEDED 12:17',
    ]);
  });

  it('leaves the card to its stopped story, which waits whatever the comments are', () => {
    const openIssueList = [prepareStoppedIssue({ commentList: [ANSWER] })];
    const openPullRequestList = [prepareAnswered(ANSWER)];

    expect(summarize(list({ openIssueList, openPullRequestList }))).toEqual([
      '4 AGENT_STOPPED 11:00',
    ]);
  });
});

describe('the waiting list', () => {
  it('gives an issue with two labels only the first reason', () => {
    const issue = prepareIssue({
      labelNameList: ['needs input', 'needs human'],
      labelEventList: [
        prepareLabelEvent('09:00', 'needs input'),
        prepareLabelEvent('11:00', 'needs human'),
      ],
    });

    expect(summarizeIssue(issue)).toEqual(['4 AGENT_STOPPED 11:00']);
  });

  it('has the oldest first over all repositories, then the smaller number', () => {
    const waitingList = prepareWaitingList([
      prepareRepository({
        repository: { owner: 'owner', name: 'docket' },
        openIssueList: [
          prepareStoppedIssue({ number: 9 }, '10:00'),
          prepareStoppedIssue({ number: 8 }, '10:00'),
        ],
      }),
      prepareRepository({
        repository: { owner: 'owner', name: 'supertool' },
        openIssueList: [prepareStoppedIssue({ number: 10 }, '09:00')],
      }),
    ]);

    expect(waitingList.map(({ repository, number }) => `${repository.name} ${number}`)).toEqual([
      'supertool 10',
      'docket 8',
      'docket 9',
    ]);
  });

  it('takes the names of the labels from the config, without regard to case', () => {
    const waitingList = list({
      labelNames: { approved: 'Ok to merge', needsHuman: 'owner needed', needsInput: 'question' },
      openPullRequestList: [
        prepareRiskyPull({
          number: 1,
          branch: 'x',
          labelNameList: ['ok to merge'],
          labelEventList: [prepareLabelEvent('12:30', 'OK to merge')],
        }),
      ],
      openIssueList: [
        prepareIssue({
          number: 2,
          labelNameList: ['Owner Needed'],
          labelEventList: [prepareLabelEvent('11:00', 'Owner needed')],
        }),
        prepareIssue({
          number: 3,
          labelNameList: ['question'],
          labelEventList: [prepareLabelEvent('12:00', 'question')],
        }),
        prepareStoppedIssue({}),
      ],
    });

    expect(summarize(waitingList)).toEqual(['2 AGENT_STOPPED 11:00', '3 QUESTION_TO_ANSWER 12:00']);
  });
});
