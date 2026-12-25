import { Pool } from 'pg';
import { describe, expect, it } from 'vitest';

import type { LiveApp } from '../helpers/live-app';
import type { LocalPull } from '../helpers/local-github';

import {
  fetchSummary,
  formatTime,
  preparePull,
  prepareReview,
  prepareRiskyPull,
  prepareStoppedIssue,
  setTime,
  useLiveQueue,
} from '../helpers/live-queue';
import { DEFAULT_CONFIG } from '../helpers/local-github';

type LocalRepository = Parameters<typeof github.repositoryByName.set>[1];

const CHANGED_LATER = '2026-12-24T13:00:30Z';
const BOTH_WAIT = '5 APPROVAL_NEEDED, 6 AGENT_STOPPED';
const PART_PATTERN = /\/(?:\d+\/(?:comments|files|events)|activity)\?/u;

const DEVIATION = {
  body: '<!-- afk:role=team-lead agent=team-lead-1 kind=deviation item=A1 of=abc -->\nText',
  createdAt: '2026-12-24T10:30:00Z',
};

const { github, start, getDatabaseUrl } = useLiveQueue();

const setRepository = (repository: Partial<LocalRepository> = {}): void => {
  github.repositoryByName.set('owner/demo', {
    pullList: [prepareRiskyPull()],
    issueList: [prepareStoppedIssue()],
    ...repository,
  });
};

const getPartPathList = (): string[] =>
  github.pathList
    .filter((path) => PART_PATTERN.test(path))
    .map((path) => path.replace('/repos/owner/demo/', '').replace(/\?.*/u, ''))
    .toSorted();

/** Read at 13:00; the next answer is read again two minutes later. */
const readOnce = async (repository?: Partial<LocalRepository>): Promise<LiveApp> => {
  setRepository(repository);
  const app = await start();
  await app.fetchQueue();
  github.requestList = [];
  setTime('13:02:00');

  return app;
};

describe('open items of a live repository', () => {
  it('wait by the rules of the recorded ones', async () => {
    setRepository({
      issueList: [prepareStoppedIssue(), { number: 7, updatedAt: '2026-12-24T11:00:00Z' }],
    });
    const app = await start();
    const { waitingList } = await app.fetchQueue();

    expect(waitingList).toEqual([
      {
        repository: { owner: 'owner', name: 'demo' },
        number: 5,
        title: 'feat: change 5',
        url: 'https://github.com/owner/demo/pull/5',
        waitingSince: '2026-12-24T10:00:00Z',
        reason: {
          code: 'APPROVAL_NEEDED',
          riskyLineCount: 3,
          riskyKindList: ['AGENT_RULES'],
          riskyDirectoryList: [],
        },
      },
      {
        repository: { owner: 'owner', name: 'demo' },
        number: 6,
        title: 'feat: change 6',
        url: 'https://github.com/owner/demo/issues/6',
        waitingSince: '2026-12-24T11:00:00Z',
        reason: { code: 'AGENT_STOPPED', itemIdList: [], reportSentence: null },
      },
    ]);
    expect(getPartPathList()).toEqual([
      'issues/5/comments',
      'issues/6/comments',
      'issues/6/events',
      'pulls/5/files',
    ]);
  });

  it('are asked for by the parameters that GitHub knows', async () => {
    setRepository({
      pullList: [prepareRiskyPull({ labelNameList: ['approved'], pushedAt: CHANGED_LATER })],
      issueList: [],
    });
    const app = await start();
    await app.fetchQueue();

    expect(github.pathList).toEqual(
      expect.arrayContaining(
        [
          'pulls?state=open&sort=created&direction=asc&per_page=100&page=1',
          'issues?state=open&sort=created&direction=asc&per_page=100&page=1',
          'issues/5/events?per_page=100&page=1',
          'activity?ref=refs%2Fheads%2FDOCKET-9%2Fx&per_page=100',
        ].map((path) => `/repos/owner/demo/${path}`),
      ),
    );
  });

  it('do not wait when they are merged or closed, whatever their labels are', async () => {
    const app = await readOnce();
    const mergedPull = prepareRiskyPull({
      isOpen: false,
      mergedAt: CHANGED_LATER,
      updatedAt: CHANGED_LATER,
      labelNameList: ['needs human'],
    });
    setRepository({ pullList: [mergedPull], issueList: [] });

    expect(await fetchSummary(app)).toMatchObject({ waiting: '', numbers: '5' });
  });

  it('read the story of a pull request, also without a label on it', async () => {
    setRepository({
      pullList: [
        prepareRiskyPull({
          branch: 'DOCKET-6/x',
          fileNameList: [],
          labelNameList: ['needs human'],
        }),
      ],
      issueList: [
        prepareStoppedIssue({ labelNameList: [], labelEventList: [], commentList: [DEVIATION] }),
      ],
    });
    const app = await start();

    expect(await app.fetchQueue()).toMatchObject({
      waitingList: [{ number: 5, reason: { code: 'AGENT_STOPPED', itemIdList: ['A1'] } }],
    });
  });
});

describe('an open pull request that is not for the owner to approve', () => {
  it.each<[string, Partial<LocalPull>]>([
    ['a draft', { isDraft: true }],
    ['from a fork', { headRepository: 'owner/fork' }],
    ['from a deleted fork', { headRepository: null }],
  ])('does not wait when it is %s', async (_name, pull) => {
    setRepository({ pullList: [prepareRiskyPull(), prepareRiskyPull({ number: 8, ...pull })] });

    expect(await fetchSummary(await start())).toMatchObject({ waiting: BOTH_WAIT });
  });

  it.each([
    ['fork', 'owner/fork'],
    ['deleted fork', null],
  ])('is not the one of a story by the branch of a %s', async (_name, headRepository) => {
    setRepository({
      pullList: [
        prepareRiskyPull({ branch: 'DOCKET-6/x', headRepository, labelNameList: ['needs human'] }),
      ],
      issueList: [
        prepareStoppedIssue({ labelNameList: [], labelEventList: [], commentList: [DEVIATION] }),
      ],
    });
    const app = await start();

    expect(await app.fetchQueue()).toMatchObject({
      waitingList: [{ number: 5, reason: { code: 'AGENT_STOPPED', itemIdList: [] } }],
    });
    expect(getPartPathList()).not.toContain('issues/6/comments');
  });
});

describe('open items in a second reading', () => {
  it('are over after a valid approval', async () => {
    const app = await readOnce();
    setRepository({
      pullList: [
        prepareRiskyPull({
          updatedAt: CHANGED_LATER,
          labelNameList: ['approved'],
          labelEventList: [{ labelName: 'approved', createdAt: CHANGED_LATER }],
          pushedAt: '2026-12-24T09:00:00Z',
        }),
      ],
    });

    expect(await fetchSummary(app)).toMatchObject({ waiting: '6 AGENT_STOPPED' });
  });

  it('are among the merged ones after the merge', async () => {
    const app = await readOnce();
    setRepository({
      pullList: [
        prepareRiskyPull({ isOpen: false, updatedAt: CHANGED_LATER, mergedAt: CHANGED_LATER }),
      ],
    });

    expect(await fetchSummary(app)).toMatchObject({ waiting: '6 AGENT_STOPPED', numbers: '5' });
  });

  it('are merged when the merge falls between the list of the open ones and of the closed ones', async () => {
    const app = await readOnce();
    github.intercept = ({ path }) =>
      path.includes('state=closed')
        ? {
            body: [
              {
                number: 5,
                title: 'merged',
                html_url: 'https://github.com/owner/demo/pull/5',
                body: null,
                user: { login: 'owner' },
                updated_at: CHANGED_LATER,
                merged_at: CHANGED_LATER,
                head: { sha: 'x' },
              },
            ],
          }
        : undefined;

    expect(await fetchSummary(app)).toMatchObject({ waiting: '6 AGENT_STOPPED', numbers: '5' });
  });

  it('are not asked for their parts when nothing changed', async () => {
    const app = await readOnce();

    expect(await fetchSummary(app)).toMatchObject({
      waiting: BOTH_WAIT,
      repositoryByName: { demo: { readAt: formatTime('13:02:00'), failure: null } },
    });
    expect(getPartPathList()).toEqual([]);
  });

  it('are asked again when they changed less than a minute before the first one', async () => {
    const app = await readOnce({
      pullList: [prepareRiskyPull({ updatedAt: '2026-12-24T12:59:30Z' })],
      issueList: [],
    });

    expect(await fetchSummary(app)).toMatchObject({ waiting: '5 APPROVAL_NEEDED' });
    expect(getPartPathList()).toEqual(['issues/5/comments', 'pulls/5/files']);
  });

  it('get only the missing part after a label was renamed', async () => {
    const issue = prepareStoppedIssue({
      labelNameList: ['owner needed'],
      labelEventList: [{ labelName: 'owner needed', createdAt: '2026-12-24T10:30:00Z' }],
    });
    const pull = prepareRiskyPull({ labelNameList: ['owner needed'] });
    const app = await readOnce({ pullList: [pull], issueList: [issue] });
    const labels = { ...DEFAULT_CONFIG.labels, needsHuman: 'owner needed' };
    setRepository({
      pullList: [pull],
      issueList: [issue],
      config: { ...DEFAULT_CONFIG, labels },
    });

    expect(await fetchSummary(app)).toMatchObject({ waiting: BOTH_WAIT });
    expect(getPartPathList()).toEqual(['issues/5/events', 'issues/6/comments', 'issues/6/events']);
  });

  it('take the new name of a label from the list although GitHub dates no change', async () => {
    const app = await readOnce();
    const labels = { ...DEFAULT_CONFIG.labels, needsHuman: 'owner needed' };
    setRepository({
      issueList: [prepareStoppedIssue({ labelNameList: ['owner needed'] })],
      config: { ...DEFAULT_CONFIG, labels },
    });

    expect(await fetchSummary(app)).toMatchObject({
      waiting: '6 AGENT_STOPPED, 5 APPROVAL_NEEDED',
    });
    expect(getPartPathList()).toEqual([]);
  });

  it('stay as they were when GitHub fails for one of them', async () => {
    const app = await readOnce();
    setRepository({
      pullList: [
        prepareRiskyPull({
          updatedAt: CHANGED_LATER,
          commentList: [prepareReview({ verdict: 'changes' })],
        }),
      ],
      issueList: [],
    });
    github.intercept = ({ path }) =>
      path.includes('/issues/5/comments') ? { status: 502 } : undefined;

    expect(await fetchSummary(app)).toMatchObject({
      waiting: BOTH_WAIT,
      repositoryByName: {
        demo: {
          readAt: formatTime('13:00:00'),
          failure: { code: 'GITHUB_NOT_ANSWERING', since: formatTime('13:02:00') },
        },
      },
    });
  });

  it('are read at once when an older version stored only the merges, and those are kept', async () => {
    const app = await readOnce({
      pullList: [preparePull({ number: 1 }), prepareRiskyPull()],
    });
    const pool = new Pool({ connectionString: getDatabaseUrl() });
    await pool.query(
      "update repository set answers = answers - 'openPullPageList' - 'issuePageList'",
    );
    await pool.query('delete from item_snapshot where merged_at is null');
    await pool.end();
    setTime('13:00:10');

    expect(await fetchSummary(app)).toMatchObject({ waiting: BOTH_WAIT, numbers: '1' });
    expect(getPartPathList()).not.toContain('pulls/1/files');
  });
});
