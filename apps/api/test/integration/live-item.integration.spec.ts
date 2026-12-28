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

const ITEM_PATH = 'owner/demo/5';
const HEAD_A = 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';
const HEAD_B = 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb';
const CHANGED_LATER = '2026-12-24T13:00:30Z';
const JUST_CHANGED = '2026-12-24T12:59:30Z';
const OK = 200;
// '/repos/owner/<name>/…'
const NAME_INDEX = 3;
const FILE_PAGE_SIZE = 100;
const MAX_HEAD_COUNT = 3;
const PULL_REQUEST_PATH = '/repos/owner/demo/pulls/5';
const FILES_PATH = `${PULL_REQUEST_PATH}/files?per_page=100&page=1`;

const { github, start, setPullList, getDatabaseUrl, queryRows } = useLiveQueue();

const readAgainAt = (time: string): void => {
  github.requestList = [];
  setTime(time);
};

/** The repositories that GitHub was asked about. */
const getAskedNames = (): (string | undefined)[] => [
  ...new Set(github.pathList.map((path) => path.split('/')[NAME_INDEX])),
];

/** The headers of the requests for the files. */
const getFilesHeadersList = () =>
  github.requestList.filter(({ path }) => path === FILES_PATH).map(({ headers }) => headers);

const preparePatch = (text: string): string => `@@ -0,0 +1 @@\n+${text}`;

/** Its lines name the head, and its review is of that head. */
const preparePushed = (head: string, pull: Partial<LocalPull> = {}): LocalPull => {
  const text = head.slice(0, 1);

  return prepareRiskyPull({
    headSha: head,
    commentList: [prepareReview({ verdict: 'pass', sha: head })],
    fileList: [{ filename: 'scripts/afk/a.mjs', patch: preparePatch(text) }],
    ...pull,
  });
};

const fetchLines = async (app: LiveApp) => {
  const { item } = await app.fetchItem(ITEM_PATH);

  return { headSha: item.headSha, patchList: item.riskyFileList.map(({ patch }) => patch) };
};

const updateDatabase = async (query: string): Promise<void> => {
  const pool = new Pool({ connectionString: getDatabaseUrl() });
  await pool.query(query);
  await pool.end();
};

/** What the version before the diffs stored. */
const forgetDiffs = async (): Promise<void> =>
  updateDatabase(
    `update item_snapshot set answers = jsonb_set(
      answers - 'hasDiffs',
      '{filePageList,0,data,0}',
      (answers #> '{filePageList,0,data,0}') - 'patch'
    )`,
  );

/** Has read the pull request, but as the version before this one stored it; it is 13:02. */
const startWithoutDiffs = async (): Promise<LiveApp> => {
  setPullList(preparePushed(HEAD_A));
  const app = await start();
  await app.fetchQueue();
  await forgetDiffs();
  readAgainAt('13:02:00');

  return app;
};

/** Has read a merge of two files, but as the version before the line counts stored it; it is 13:02. */
const startWithoutLineCounts = async (): Promise<LiveApp> => {
  setPullList(preparePull({ number: 5, fileNameList: ['src/a.ts', 'src/b.ts'] }));
  const app = await start();
  const { item } = await app.fetchMergedItem(ITEM_PATH);
  await updateDatabase(
    `update item_snapshot set answers = jsonb_set(
      answers,
      '{filePageList,0,data}',
      (
        select jsonb_agg(file - 'additions' - 'deletions')
        from jsonb_array_elements(answers #> '{filePageList,0,data}') as file
      )
    )`,
  );
  readAgainAt('13:02:00');

  expect(item).toMatchObject({ fileCount: 2, lineCount: 6 });

  return app;
};

describe('one commit', () => {
  it('has the new head and only its lines after a push', async () => {
    setPullList(preparePushed(HEAD_A));
    const app = await start();

    expect(await fetchLines(app)).toEqual({ headSha: HEAD_A, patchList: [preparePatch('a')] });

    setPullList(preparePushed(HEAD_B, { updatedAt: CHANGED_LATER }));
    setTime('13:02:00');

    expect(await fetchLines(app)).toEqual({ headSha: HEAD_B, patchList: [preparePatch('b')] });
  });

  it.each([
    { moment: 'before its files are read', pathPart: 'pulls?state=open' },
    { moment: 'after its files are read', pathPart: '/pulls/5/files' },
  ])('is the pushed one when the push comes $moment', async ({ pathPart }) => {
    setPullList(preparePushed(HEAD_A));
    github.changeAfter(pathPart, () => {
      setPullList(
        preparePushed(HEAD_B, {
          updatedAt: CHANGED_LATER,
          commentList: [prepareReview({ verdict: 'changes', sha: HEAD_B })],
        }),
      );
    });
    const app = await start();
    const { item } = await app.fetchItem(ITEM_PATH);

    expect(item).toMatchObject({
      headSha: HEAD_B,
      headReview: { state: 'CHANGES_REQUESTED' },
      riskyFileList: [{ patch: preparePatch('b') }],
    });
  });

  it('has the files of one head when the push comes between two pages', async () => {
    const prepareFileList = (text: string) =>
      Array.from({ length: FILE_PAGE_SIZE + 1 }, (_value, index) => ({
        filename: `scripts/afk/${index}.mjs`,
        patch: preparePatch(text),
      }));
    setPullList(preparePushed(HEAD_A, { fileList: prepareFileList('a') }));
    github.changeAfter('/pulls/5/files', () => {
      setPullList(
        preparePushed(HEAD_B, { updatedAt: CHANGED_LATER, fileList: prepareFileList('b') }),
      );
    });
    const { headSha, patchList } = await fetchLines(await start());

    expect(headSha).toBe(HEAD_B);
    expect(patchList).toHaveLength(FILE_PAGE_SIZE + 1);
    expect(new Set(patchList)).toEqual(new Set([preparePatch('b')]));
  });

  it('stays the stored one when the head does not stop moving', async () => {
    setPullList(preparePushed(HEAD_A));
    const app = await start();
    const { item } = await app.fetchItem(ITEM_PATH);
    let pushCount = 0;
    setPullList(preparePushed(HEAD_B, { updatedAt: CHANGED_LATER }));
    github.requestList = [];
    github.intercept = ({ path }) => {
      if (path === FILES_PATH) {
        pushCount += 1;
        setPullList(preparePushed(`head-${pushCount}`, { updatedAt: CHANGED_LATER }));
      }

      return undefined;
    };
    setTime('13:02:00');

    expect(await app.fetchItem(ITEM_PATH)).toEqual({
      status: OK,
      item: {
        ...item,
        repository: {
          owner: 'owner',
          name: 'demo',
          readAt: formatTime('13:00:00'),
          failure: {
            code: 'ANSWER_NOT_READABLE',
            since: formatTime('13:02:00'),
            limitEndsAt: null,
          },
        },
      },
    });
    expect(github.pathList.filter((path) => path === PULL_REQUEST_PATH)).toHaveLength(
      MAX_HEAD_COUNT,
    );
  });

  it('is the merged one after the merge', async () => {
    setPullList(preparePushed(HEAD_A));
    const app = await start();
    const { item } = await app.fetchItem(ITEM_PATH);
    setPullList(
      preparePushed(HEAD_A, {
        isOpen: false,
        updatedAt: CHANGED_LATER,
        mergedAt: CHANGED_LATER,
      }),
    );
    setTime('13:02:00');

    expect(item.state).toBe('OPEN');
    expect(await app.fetchMergedItem(ITEM_PATH)).toMatchObject({
      status: OK,
      item: {
        state: 'MERGED',
        repository: { name: 'demo', failure: null },
        headSha: HEAD_A,
        mergedAt: CHANGED_LATER,
        fileCount: 1,
        lineCount: 3,
        reasonList: [],
        headReview: { state: 'PASSED' },
      },
    });
  });
});

describe('a merged pull request', () => {
  const REVIEW_DATA = {
    version: 1,
    story: 4,
    requirementVersion: 'x',
    itemList: [
      { id: 'B1', status: 'done', evidenceList: ['src/a.ts:4'], testList: [], text: 'It works' },
      {
        id: 'A2',
        status: 'deviated',
        evidenceList: [],
        testList: [],
        text: 'It is **fast**',
        note: 'It is slow',
      },
    ],
    mustFixList: [],
  };
  const BODY_LINE_LIST = [
    '- [ ] First?',
    '## What a user sees',
    '- [ ] Second?',
    '- [x] Done',
    '### In **Settings** ###',
    '- [ ] Third?',
  ];

  it('has the deviated item with its note, its questions under their headings and a moved spec', async () => {
    const review = prepareReview({ verdict: 'pass', sha: HEAD_A });
    setPullList(
      preparePull({
        number: 5,
        headSha: HEAD_A,
        body: BODY_LINE_LIST.join('\n'),
        commentList: [
          {
            ...review,
            body: `${review.body.replace('mustfix=0', 'mustfix=0 story=4')}\n<!-- afk-data:${JSON.stringify(REVIEW_DATA)} -->`,
          },
        ],
        fileList: [
          {
            filename: 'docs/specs/new/spec.md',
            previousFilename: 'docs/specs/old/spec.md',
            status: 'renamed',
          },
          { filename: 'src/a.ts' },
        ],
      }),
    );
    const app = await start();
    const { item } = await app.fetchMergedItem(ITEM_PATH);

    expect(item).toMatchObject({
      reasonList: [
        { code: 'QUESTION_NOT_ANSWERED', questionCount: 3, firstQuestion: 'First?' },
        { code: 'DIFFERS_FROM_STORY', itemIdList: ['A2'] },
        { code: 'USER_CAN_NOTICE', capabilityList: ['old'] },
      ],
      questionList: [
        { text: 'First?', heading: null },
        { text: 'Second?', heading: 'What a user sees' },
        { text: 'Third?', heading: 'In **Settings**' },
      ],
      changedSpecList: [
        { capability: 'old', url: expect.stringMatching(/\/pull\/5\/files#diff-[\da-f]{64}$/u) },
      ],
      storyReview: {
        state: 'LISTED',
        url: 'https://github.com/owner/demo/pull/5#issuecomment-0',
        itemList: [{ id: 'A2', text: 'It is **fast**', note: 'It is slow' }, { id: 'B1' }],
      },
    });
  });
});

describe('a closed pull request', () => {
  it.each([
    { name: 'was closed without a merge', mergedAt: null },
    { name: 'was merged 9 days ago', mergedAt: '2026-12-15T13:00:00Z' },
  ])('is unknown when it $name', async ({ mergedAt }) => {
    setPullList(preparePull({ number: 5, mergedAt }));
    const app = await start();

    expect(await app.fetchItem(ITEM_PATH)).toEqual({
      status: 404,
      item: {
        code: 'ITEM_NOT_KNOWN',
        repository: {
          owner: 'owner',
          name: 'demo',
          readAt: formatTime('13:00:00'),
          failure: null,
        },
      },
    });
  });
});

describe('the lines of a file', () => {
  it('come with their counts, and without a diff when GitHub sends none', async () => {
    setPullList(
      preparePushed(HEAD_A, {
        fileList: [
          { filename: 'scripts/afk/big.json', additions: 9000, deletions: 0 },
          {
            filename: 'docs/b.mjs',
            previousFilename: 'scripts/afk/b.mjs',
            status: 'renamed',
            additions: 1,
            deletions: 2,
            patch: preparePatch('<b>&amp;'),
          },
          { filename: 'docs/c.md' },
        ],
      }),
    );
    const app = await start();
    const { item } = await app.fetchItem(ITEM_PATH);

    expect(item).toMatchObject({ fileCount: 3, lineCount: 9006 });
    expect(item.riskyFileList).toMatchObject([
      { path: 'scripts/afk/big.json', previousPath: null, addedCount: 9000, patch: null },
      {
        path: 'docs/b.mjs',
        previousPath: 'scripts/afk/b.mjs',
        addedCount: 1,
        deletedCount: 2,
        patch: preparePatch('<b>&amp;'),
      },
    ]);
    expect(item.reason).toMatchObject({ code: 'APPROVAL_NEEDED', riskyLineCount: 9003 });
    expect(await app.fetchQueue()).toMatchObject({ waitingList: [{ reason: item.reason }] });
  });

  it('have U+FFFD where GitHub sends U+0000, which the database cannot store', async () => {
    setPullList(
      preparePushed(HEAD_A, {
        title: 'a\0b',
        fileList: [{ filename: 'scripts/afk/a.mjs', patch: preparePatch('a\0b \\u0000') }],
      }),
    );
    const app = await start();
    const { item } = await app.fetchItem(ITEM_PATH);

    expect(item).toMatchObject({
      title: 'a\uFFFDb',
      repository: { failure: null },
      riskyFileList: [{ patch: preparePatch('a\uFFFDb \\u0000') }],
    });
  });
});

describe('files stored without diffs', () => {
  it('are read once more without their ETag, and then kept', async () => {
    const app = await startWithoutDiffs();

    expect(await fetchSummary(app)).toMatchObject({ waiting: '5 APPROVAL_NEEDED' });
    expect(getFilesHeadersList()).toEqual([
      expect.not.objectContaining({ 'if-none-match': expect.anything() }),
    ]);
    expect(await fetchLines(app)).toEqual({ headSha: HEAD_A, patchList: [preparePatch('a')] });

    readAgainAt('13:04:00');
    await app.fetchQueue();

    expect(github.pathList.filter((path) => path.startsWith(PULL_REQUEST_PATH))).toEqual([]);
  });

  it('stay in the queue while GitHub does not answer', async () => {
    const app = await startWithoutDiffs();
    github.intercept = () => ({ status: 502 });

    expect(await fetchSummary(app)).toMatchObject({
      waiting: '5 APPROVAL_NEEDED',
      repositoryByName: {
        demo: { readAt: formatTime('13:00:00'), failure: { code: 'GITHUB_NOT_ANSWERING' } },
      },
    });
    expect(await fetchLines(app)).toEqual({ headSha: HEAD_A, patchList: [null] });
  });
});

describe('a merge stored without line counts', () => {
  const NOT_COUNTED = { state: 'MERGED', fileCount: 2, lineCount: null };

  it('has no number of lines, and its files are not read again', async () => {
    const app = await startWithoutLineCounts();

    expect(await app.fetchMergedItem(ITEM_PATH)).toMatchObject({
      status: OK,
      item: {
        ...NOT_COUNTED,
        repository: { readAt: formatTime('13:02:00'), failure: null },
      },
    });
    expect(github.pathList).not.toEqual([]);
    expect(github.pathList.filter((path) => path.includes('/5'))).toEqual([]);
  });

  it('stays known while GitHub does not answer', async () => {
    const app = await startWithoutLineCounts();
    github.intercept = () => ({ status: 502 });

    expect(await app.fetchMergedItem(ITEM_PATH)).toMatchObject({
      status: OK,
      item: {
        ...NOT_COUNTED,
        repository: {
          readAt: formatTime('13:00:00'),
          failure: { code: 'GITHUB_NOT_ANSWERING' },
        },
      },
    });
  });
});

describe('the merge commit', () => {
  const TEST_MERGE = 'cccccccccccccccccccccccccccccccccccccccc';
  const MERGE = 'dddddddddddddddddddddddddddddddddddddddd';
  const STORED_QUERY =
    "select answers::text like '%merge_commit_sha%' as has_it from item_snapshot";

  it('is not stored for an open pull request, and is there after the merge', async () => {
    setPullList(preparePushed(HEAD_A, { mergeCommitSha: TEST_MERGE }));
    const app = await start();
    const { item } = await app.fetchItem(ITEM_PATH);

    expect(item).not.toHaveProperty('mergeCommitSha');
    expect(await queryRows(STORED_QUERY)).toEqual([{ has_it: false }]);

    setPullList(
      preparePushed(HEAD_A, {
        isOpen: false,
        updatedAt: CHANGED_LATER,
        mergedAt: CHANGED_LATER,
        mergeCommitSha: MERGE,
      }),
    );
    setTime('13:02:00');

    expect(await app.fetchMergedItem(ITEM_PATH)).toMatchObject({
      item: { headSha: HEAD_A, mergeCommitSha: MERGE },
    });
  });

  it('is not known for a merge that was stored without it, and GitHub is not asked for it', async () => {
    setPullList(preparePull({ number: 5 }));
    const app = await start();

    expect(await app.fetchMergedItem(ITEM_PATH)).toMatchObject({
      item: { mergeCommitSha: 'merge-5' },
    });

    await updateDatabase("update item_snapshot set answers = answers #- '{pull,merge_commit_sha}'");
    await updateDatabase(
      "update repository set answers = answers #- '{pullPageList,0,data,0,merge_commit_sha}'",
    );
    readAgainAt('13:02:00');

    expect(await app.fetchMergedItem(ITEM_PATH)).toMatchObject({
      status: OK,
      item: {
        state: 'MERGED',
        mergeCommitSha: null,
        repository: { readAt: formatTime('13:02:00'), failure: null },
      },
    });
    expect(github.pathList.filter((path) => path.includes('/5'))).toEqual([]);
  });
});

describe('an open pull request in a second reading', () => {
  it('is asked for with every ETag but for one check of its head when it had just changed', async () => {
    setPullList(preparePushed(HEAD_A, { updatedAt: JUST_CHANGED }));
    const app = await start();
    const { item } = await app.fetchItem(ITEM_PATH);
    readAgainAt('13:02:00');
    const second = await app.fetchItem(ITEM_PATH);

    expect(
      github.requestList
        .filter(({ headers }) => headers['if-none-match'] === undefined)
        .map(({ path }) => path),
    ).toEqual([PULL_REQUEST_PATH]);
    expect(github.pathList).toEqual(
      expect.arrayContaining([
        FILES_PATH,
        '/repos/owner/demo/issues/5/comments?per_page=100&page=1',
      ]),
    );
    expect(second.item).toEqual({
      ...item,
      repository: { ...item.repository, readAt: formatTime('13:02:00') },
    });
  });

  it('gets no check of its head when it did not change since a settled reading', async () => {
    setPullList(preparePushed(HEAD_A));
    const app = await start();
    await app.fetchQueue();
    readAgainAt('13:02:00');
    await app.fetchQueue();

    expect(github.pathList.filter((path) => path.startsWith(PULL_REQUEST_PATH))).toEqual([]);
  });
});

describe('the reading for an item', () => {
  const OLD_MERGE = preparePull({
    number: 1,
    updatedAt: '2026-12-18T14:00:00Z',
    mergedAt: '2026-12-18T14:00:00Z',
  });

  it('is only of its repository and has the window of the queue', async () => {
    setPullList(preparePushed(HEAD_A), OLD_MERGE);
    github.repositoryByName.set('owner/other', { pullList: [preparePull({ number: 2 })] });
    const app = await start({ repositoryNameList: ['demo', 'other'] });
    await app.fetchQueue();
    readAgainAt('13:02:00');

    expect(await app.fetchItem(ITEM_PATH)).toMatchObject({ status: OK });
    expect(getAskedNames()).toEqual(['demo']);

    readAgainAt('13:02:30');

    expect(await fetchSummary(app)).toMatchObject({ numbers: '1 2' });
    expect(getAskedNames()).toEqual(['other']);
  });

  it('is shared with the queue that is asked for at the same time', async () => {
    setPullList(preparePushed(HEAD_A), OLD_MERGE);
    const app = await start();
    const [answer, summary] = await Promise.all([app.fetchItem(ITEM_PATH), fetchSummary(app)]);

    expect(answer).toMatchObject({ status: OK, item: { number: 5 } });
    expect(summary).toMatchObject({ waiting: '5 APPROVAL_NEEDED', numbers: '1' });
    expect(new Set(github.pathList).size).toBe(github.pathList.length);
  });

  it('does not begin for a repository that Docket does not read', async () => {
    const app = await start();

    expect(await app.fetchItem('owner/other/5')).toEqual({
      status: 404,
      item: { code: 'ITEM_NOT_KNOWN', repository: null },
    });
    expect(github.pathList).toEqual([]);
  });
});

describe('an open issue', () => {
  const ISSUE_PATH = 'owner/demo/6';
  const ISSUE_LIST_PATH =
    '/repos/owner/demo/issues?state=open&sort=created&direction=asc&per_page=100&page=1';
  // The start of the SHA-256 of "abc".
  const STOPPED_ISSUE = prepareStoppedIssue({
    body: '## Behaviour\n\n1. abc\n',
    commentList: [
      {
        body: '<!-- afk:role=team-lead agent=team-lead-1 kind=deviation item=B1 of=ba7816bf8f01 -->\nWhy.',
        createdAt: '2026-12-24T10:00:00Z',
      },
    ],
  });
  const setIssueList = (...issueList: (typeof STOPPED_ISSUE)[]): void => {
    github.repositoryByName.set('owner/demo', { pullList: [], issueList });
  };

  /** Has read the issue twice, but as the version before its text stored it; it is 13:04. */
  const startWithoutTexts = async () => {
    setIssueList(STOPPED_ISSUE);
    const app = await start();
    await app.fetchQueue();
    readAgainAt('13:02:00');
    await app.fetchQueue();
    const usualPathList = github.pathList;
    await updateDatabase(`update item_snapshot set answers = answers #- '{issue,body}'`);
    await updateDatabase(
      `update repository set answers = answers #- '{issuePageList,0,data,0,body}'`,
    );
    readAgainAt('13:04:00');

    return { app, usualPathList };
  };

  const getListEtagList = () =>
    github.requestList
      .filter(({ path }) => path === ISSUE_LIST_PATH)
      .map(({ headers }) => headers['if-none-match']);

  it('is unknown after it was closed', async () => {
    setIssueList(STOPPED_ISSUE);
    const app = await start();

    expect(await app.fetchIssue(ISSUE_PATH)).toMatchObject({
      status: OK,
      item: { state: 'OPEN_ISSUE', deviationList: [{ id: 'B1', text: 'abc', reason: 'Why.' }] },
    });

    setIssueList();
    setTime('13:02:00');

    expect(await app.fetchIssue(ISSUE_PATH)).toMatchObject({
      status: 404,
      item: { code: 'ITEM_NOT_KNOWN', repository: { readAt: formatTime('13:02:00') } },
    });
  });

  it('that has no waiting label and no pull request is answered without its comments', async () => {
    setIssueList({ ...STOPPED_ISSUE, labelNameList: [], labelEventList: [] });
    const app = await start();

    expect(await app.fetchIssue(ISSUE_PATH)).toMatchObject({
      status: OK,
      item: { state: 'OPEN_ISSUE', reason: null, deviationList: [], agentComment: null },
    });
    expect(github.pathList).toContain(ISSUE_LIST_PATH);
    expect(github.pathList.filter((path) => path.includes('/6/comments'))).toEqual([]);
  });

  it('that was stored without its text stays readable while GitHub does not answer', async () => {
    const { app } = await startWithoutTexts();
    github.intercept = () => ({ status: 502 });

    expect(await app.fetchIssue(ISSUE_PATH)).toMatchObject({
      status: OK,
      item: {
        repository: {
          readAt: formatTime('13:02:00'),
          failure: { code: 'GITHUB_NOT_ANSWERING' },
        },
        deviationList: [{ id: 'B1', text: null, reason: 'Why.' }],
      },
    });
  });

  it('gets its text from one list without an ETag, with no request more than usual', async () => {
    const { app, usualPathList } = await startWithoutTexts();

    expect(await app.fetchIssue(ISSUE_PATH)).toMatchObject({
      item: { deviationList: [{ id: 'B1', text: 'abc', reason: 'Why.' }] },
    });
    expect(github.pathList).toEqual(usualPathList);
    expect(getListEtagList()).toEqual([undefined]);

    readAgainAt('13:06:00');
    await app.fetchQueue();

    expect(getListEtagList()).toEqual([expect.any(String)]);
  });
});
