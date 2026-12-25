import type { INestApplication } from '@nestjs/common';

import { Test } from '@nestjs/testing';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type { ItemResponseDto } from '../../src/modules/item/dtos/item-response.dto';

import { AppModule } from '../../src/app/app.module';
import { configureApplication } from '../../src/app/configure-application';
import { ENV } from '../../src/app/env.schema';

const CLOSED_PORT_URL = 'postgres://test:test@127.0.0.1:1/test';
const HEAD_SHA = '0bf46d3116ff4eeddbb121e3c4e491e8f0200156';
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

describe('GET /api/items/:owner/:repo/:number', () => {
  let app: INestApplication | undefined = undefined;
  let url = '';

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(ENV)
      .useValue({ DOCKET_GITHUB: 'fixture', PORT: 0, DATABASE_URL: CLOSED_PORT_URL })
      .compile();
    app = moduleRef.createNestApplication();
    configureApplication(app);
    await app.listen(0, '127.0.0.1');
    url = `${await app.getUrl()}/api/items`;
  });

  afterAll(async () => {
    await app?.close();
  });

  const fetchItem = async (path: string) => {
    const response = await fetch(`${url}/${path}`);

    return { status: response.status, item: (await response.json()) as ItemResponseDto };
  };

  it('returns the recorded #229 with the risky files in their groups', async () => {
    const { item } = await fetchItem('owner/supertool/229');

    expect(item).toMatchObject({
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
    it.each(['999', '230', '190', 'abc', '229.0', '-229', '0'])(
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
