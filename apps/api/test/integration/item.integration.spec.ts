import type { NestExpressApplication } from '@nestjs/platform-express';

import { Test } from '@nestjs/testing';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type { ItemResponseDto } from '../../src/modules/item/dtos/item-response.dto';
import type { MergedItemResponseDto } from '../../src/modules/item/dtos/merged-item-response.dto';
import type { OpenIssueResponseDto } from '../../src/modules/item/dtos/open-issue-response.dto';
import type { QueueResponseDto } from '../../src/modules/queue/dtos/queue-response.dto';

import { AppModule } from '../../src/app/app.module';
import { configureApplication } from '../../src/app/configure-application';
import { ENV } from '../../src/app/env.schema';

const CLOSED_PORT_URL = 'postgres://test:test@127.0.0.1:1/test';
const HEAD_SHA = '0bf46d3116ff4eeddbb121e3c4e491e8f0200156';
const RECORDED_MERGE_COUNT = 13;
const ISSUE_NUMBER = 230;
const REPOSITORY = {
  owner: 'owner',
  name: 'supertool',
  readAt: '2026-12-24T13:00:00Z',
  failure: null,
};

const countByGroup = ({ riskyFileList }: ItemResponseDto) =>
  Object.fromEntries(
    ['RULES', 'CODE', 'TESTS'].map((group) => {
      const fileList = riskyFileList.filter((file) => file.group === group);
      const lineCount = fileList.reduce(
        (sum, { addedCount, deletedCount }) => sum + addedCount + deletedCount,
        0,
      );

      return [group, { fileCount: fileList.length, lineCount }];
    }),
  );

let app: NestExpressApplication | undefined = undefined;
let apiUrl = '';
let url = '';

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(ENV)
    .useValue({ DOCKET_GITHUB: 'fixture', PORT: 0, DATABASE_URL: CLOSED_PORT_URL })
    .compile();
  app = moduleRef.createNestApplication<NestExpressApplication>();
  configureApplication(app);
  await app.listen(0, '127.0.0.1');
  apiUrl = `${await app.getUrl()}/api`;
  url = `${apiUrl}/items`;
});

afterAll(async () => {
  await app?.close();
});

const fetchMerged = async (number: string) => {
  const response = await fetch(`${url}/owner/supertool/${number}`);

  return (await response.json()) as MergedItemResponseDto;
};

const fetchItem = async (path: string) => {
  const response = await fetch(`${url}/${path}`);

  return { status: response.status, item: (await response.json()) as ItemResponseDto };
};

describe('GET /api/items/:owner/:repo/:number', () => {
  it('returns the recorded #229 with the risky files in their groups', async () => {
    const { item } = await fetchItem('owner/supertool/229');

    expect(item).toMatchObject({
      state: 'OPEN',
      repository: REPOSITORY,
      number: 229,
      title: "fix(afk): carry out the owner's comments on the pull request of a story (SDD-12)",
      url: 'https://github.com/owner/supertool/pull/229',
      headSha: HEAD_SHA,
      reason: { code: 'APPROVAL_NEEDED', riskyLineCount: 325 },
      headReview: { state: 'PASSED', createdAt: '2026-12-24T12:17:17Z' },
      fileCount: 15,
      lineCount: 348,
      riskyFileList: { length: 12 },
    });
    expect(countByGroup(item)).toEqual({
      RULES: { fileCount: 3, lineCount: 22 },
      CODE: { fileCount: 4, lineCount: 82 },
      TESTS: { fileCount: 5, lineCount: 221 },
    });
    expect(item.riskyFileList.every(({ patch }) => patch?.startsWith('@@ ') === true)).toBe(true);
    expect(item.riskyFileList.map((file) => file.url)).toContain(
      `https://github.com/owner/supertool/blob/${HEAD_SHA}/scripts/afk/gh.mjs`,
    );
  });

  it('returns the recorded #231, which has no reason and no risky file', async () => {
    expect(await fetchItem('owner/supertool/231')).toMatchObject({
      status: 200,
      item: {
        reason: null,
        headReview: { state: 'CHANGES_REQUESTED' },
        fileCount: 12,
        lineCount: 202,
        riskyFileList: [],
      },
    });
  });

  it.each(['229', '231'])('has no comment of an agent for #%s', async (number) => {
    const { item } = await fetchItem(`owner/supertool/${number}`);

    expect(item.agentComment).toBeNull();
  });

  it('does not look at the case of the address', async () => {
    expect(await fetchItem('Owner/SuperTool/229')).toEqual(await fetchItem('owner/supertool/229'));
  });

  describe('the requirements in the review', () => {
    it('returns what the review of #231 says about each requirement, the open points first', async () => {
      const {
        item: { storyReview },
      } = await fetchItem('owner/supertool/231');
      const { itemList } = storyReview;

      expect(storyReview).toMatchObject({
        state: 'LISTED',
        url: 'https://github.com/owner/supertool/pull/231#issuecomment-8033339926',
      });
      expect(
        itemList.map(({ id, status, group, isClaim }) => [id, status, group, isClaim]),
      ).toEqual([
        ['A2', 'deviated', 'DEVIATED', false],
        ['B1', 'unclear', 'OPEN', false],
        ['B2', 'unclear', 'OPEN', false],
        ['B4', 'unclear', 'OPEN', false],
        ['A3', 'done', 'CLAIM', true],
        ['A5', 'done', 'CLAIM', true],
        ['B3', 'done', 'REST', false],
        ['A1', 'done', 'REST', false],
        ['A4', 'done', 'REST', false],
        ['A6', 'done', 'REST', false],
        ['A7', 'done', 'REST', false],
        ['A8', 'done', 'REST', false],
      ]);
      expect(itemList.find(({ id }) => id === 'A2')).toMatchObject({
        note: expect.stringMatching(/^Both reasons hold\./u),
        proofList: [],
      });
    });

    it('returns the places in the code of #231 before the ones in its tests', async () => {
      const {
        item: { storyReview },
      } = await fetchItem('owner/supertool/231');
      const proofList = storyReview.itemList.find(({ id }) => id === 'B3')?.proofList ?? [];
      const directory = 'packages/features/src/transactions-import/ui/import-flow';

      expect(proofList.map(({ kind, text }) => [kind, text])).toEqual([
        ['FILE', `${directory}/format-file-size.ts:8-11`],
        ['FILE', `${directory}/ImportDropzone.tsx:40`],
        ['FILE', `${directory}/ImportDropzone.tsx:72`],
        ['FILE', `${directory}/format-file-size.test.ts:6-17`],
        ['FILE', `${directory}/ImportDropzone.test.tsx:112-135`],
      ]);
      expect(proofList[0]?.place).toEqual({
        path: `${directory}/format-file-size.ts`,
        startLine: 8,
        endLine: 11,
        url: `https://github.com/owner/supertool/blob/3b279fed0b6ebc22c2717bf536ba5bdfdfe17382/${directory}/format-file-size.ts#L8-L11`,
      });
    });

    it('has no items for #229, whose review belongs to no story', async () => {
      const { item } = await fetchItem('owner/supertool/229');

      expect(item.storyReview).toEqual({
        state: 'NO_STORY',
        url: 'https://github.com/owner/supertool/pull/229#issuecomment-8032606097',
        itemList: [],
      });
    });
  });

  describe('an unknown item', () => {
    it.each(['999', 'abc', '229.0', '-229', '0'])(
      'answers 404 with the state of the repository for %s',
      async (number) => {
        expect(await fetchItem(`owner/supertool/${number}`)).toEqual({
          status: 404,
          item: { code: 'ITEM_NOT_KNOWN', repository: REPOSITORY },
        });
      },
    );

    it('answers 404 without a repository for one that Docket does not read', async () => {
      expect(await fetchItem('owner/other/229')).toEqual({
        status: 404,
        item: { code: 'ITEM_NOT_KNOWN', repository: null },
      });
    });
  });
});

const fetchIssue = async () => {
  const response = await fetch(`${url}/owner/supertool/${ISSUE_NUMBER}`);

  return (await response.json()) as OpenIssueResponseDto;
};

describe('an open issue', () => {
  const ISSUE_URL = 'https://github.com/owner/supertool/issues/230';
  it('returns the recorded #230 with its reason and its pull request', async () => {
    expect(await fetchIssue()).toMatchObject({
      state: 'OPEN_ISSUE',
      repository: REPOSITORY,
      number: 230,
      title: 'The import screen reads well on a phone',
      url: ISSUE_URL,
      reason: { code: 'AGENT_STOPPED', itemIdList: ['A2'] },
      waitingSince: '2026-12-24T12:41:38Z',
      pullRequest: {
        number: 231,
        title: 'fix(features): make the import screen read well on a phone',
      },
    });
  });

  it('has the reason, the time and the ids of its card', async () => {
    const response = await fetch(`${apiUrl}/queue?timeZone=UTC`);
    const { waitingList } = (await response.json()) as QueueResponseDto;
    const { reason, waitingSince, deviationList } = await fetchIssue();

    const card = waitingList.find(({ number }) => number === ISSUE_NUMBER);

    expect(card).toMatchObject({ reason, waitingSince });
    expect(card).toMatchObject({
      reason: { itemIdList: deviationList.map(({ id }) => id) },
    });
  });

  it('has the text of A2 and the reason of its deviation', async () => {
    const { deviationList } = await fetchIssue();

    expect(deviationList).toEqual([
      {
        id: 'A2',
        text: expect.stringMatching(
          /^Visual QA through `docs\/ai\/knowledge\/visual-qa\.md` in both themes/u,
        ),
        reason: expect.stringMatching(/^A2 is met with two differences\./u),
      },
    ]);
  });

  it('has the whole report of 12:41', async () => {
    const { agentComment } = await fetchIssue();

    expect(agentComment).toEqual({
      text: expect.stringMatching(
        /^This story waits for the owner's decision on `A2`\.[^]*\*\*State of #231[^]*covers everything\.\n$/u,
      ),
      createdAt: '2026-12-24T12:41:20Z',
      url: `${ISSUE_URL}#issuecomment-8033233308`,
    });
  });
});

describe('a merged pull request', () => {
  const PULL_URL = 'https://github.com/owner/supertool/pull';

  it('returns the recorded #196 with its questions and specs', async () => {
    const item = await fetchMerged('196');
    const [firstQuestion] = item.questionList;

    expect(item).toMatchObject({
      state: 'MERGED',
      repository: REPOSITORY,
      number: 196,
      title:
        'refactor(features): move the categories, the profile and the account delete into slices (ARCH-08)',
      url: `${PULL_URL}/196`,
      headSha: '285ada714547a45184c1f25dd86193c3ac71c3e5',
      mergedAt: '2026-12-23T07:08:04Z',
      fileCount: 97,
      lineCount: 4486,
      reasonList: [
        { code: 'QUESTION_NOT_ANSWERED', questionCount: 10, firstQuestion: firstQuestion?.text },
        { code: 'USER_CAN_NOTICE', capabilityList: ['categories', 'settings'] },
      ],
      questionList: { length: 10 },
      changedSpecList: [
        {
          capability: 'categories',
          url: `${PULL_URL}/196/files#diff-665b38eee73f738032db5f0674f551ab5927b5c97583c4ebec60e27cca8bb527`,
        },
        {
          capability: 'settings',
          url: `${PULL_URL}/196/files#diff-a81f8e3f915aad220de4db5ed8dfe1f07c646e48749bc79960f01536af712ced`,
        },
      ],
      headReview: { state: 'PASSED' },
      storyReview: {
        state: 'NO_STORY',
        url: `${PULL_URL}/196#issuecomment-7983294880`,
        itemList: [],
      },
    });
    expect(firstQuestion?.text).toBe(
      'The form of a category offers only main categories as parents.',
    );
    expect(new Set(item.questionList.map(({ heading }) => heading))).toEqual(
      new Set(['What a user can notice']),
    );
  });

  it('returns the recorded #219, which is quiet', async () => {
    expect(await fetchMerged('219')).toMatchObject({
      state: 'MERGED',
      fileCount: 11,
      lineCount: 459,
      reasonList: [],
      questionList: [],
      changedSpecList: [],
    });
  });

  it('returns the review of #204 with its items and the places at the merged commit', async () => {
    const { headReview, storyReview } = await fetchMerged('204');
    const placeUrlList = storyReview.itemList
      .flatMap(({ proofList }) => proofList)
      .flatMap(({ place }) => place?.url ?? []);

    expect(headReview).toEqual({ state: 'PASSED', createdAt: '2026-12-23T06:57:42Z' });
    expect(storyReview).toMatchObject({
      state: 'LISTED',
      url: `${PULL_URL}/204#issuecomment-7983031795`,
      itemList: { length: 10 },
    });
    expect(placeUrlList).not.toEqual([]);
    expect(
      placeUrlList.filter(
        (placeUrl) => !placeUrl.includes('/blob/281bc7b7703a358f1e879b04f818bb5ba24946ae/'),
      ),
    ).toEqual([]);
  });

  it('returns #131 without a review, because only an older commit has one', async () => {
    expect(await fetchMerged('131')).toMatchObject({
      reasonList: [{ code: 'MERGED_PAST_REVIEW' }],
      headReview: null,
      storyReview: { state: 'NO_REVIEW', url: null, itemList: [] },
    });
  });

  it('has the reasons of its row and the number of questions in them, for every merge', async () => {
    const response = await fetch(`${apiUrl}/queue?timeZone=UTC`);
    const { dayList } = (await response.json()) as QueueResponseDto;
    const rowList = [
      ...dayList.flatMap((day) => day.rowList),
      ...dayList.flatMap((day) =>
        day.quietList.map((pullRequest) => Object.assign(pullRequest, { reasonList: [] })),
      ),
    ].map(({ number, reasonList }) => ({ number, reasonList }));
    const itemList = await Promise.all(rowList.map(async ({ number }) => fetchMerged(`${number}`)));

    expect(rowList).toHaveLength(RECORDED_MERGE_COUNT);
    expect(itemList.map(({ number, reasonList }) => ({ number, reasonList }))).toEqual(rowList);
    expect(itemList.map(({ questionList }) => questionList.length)).toEqual(
      rowList.map(({ reasonList }) =>
        reasonList.reduce(
          (count, reason) => ('questionCount' in reason ? reason.questionCount : count),
          0,
        ),
      ),
    );
  });
});
