import { NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';

import type { QueueService } from '../queue/queue.service';

import { ItemService } from './item.service';

const REPOSITORY = {
  owner: 'owner',
  name: 'demo',
  readAt: '2026-12-24T13:00:00Z',
  failure: null,
};
const HEAD_REVIEW = { state: 'PASSED', createdAt: '2026-12-24T10:00:00Z' };
const NO_REVIEW = { state: 'NO_REVIEW', url: null, itemList: [] };
const REVIEW_URL = 'https://github.com/owner/demo/pull/5#issuecomment-7';
const RISKY_FILE = {
  path: 'scripts/afk/a.mjs',
  status: 'modified',
  addedCount: 2,
  deletedCount: 1,
  lineCount: 3,
  patch: '@@ -1 +1 @@',
};
const PULL_REQUEST = {
  number: 5,
  title: 'title',
  url: 'https://github.com/owner/demo/pull/5',
  headSha: 'abc',
  fileList: [RISKY_FILE, { ...RISKY_FILE, path: 'docs/a.md', lineCount: 4 }],
};
const COUNTED = { path: 'src/a.ts', lineCount: 3 };
const NOT_COUNTED = { path: 'src/b.ts', lineCount: null };
const AGENT_COMMENT = {
  text: 'It stopped.',
  createdAt: '2026-12-24T10:00:00Z',
  url: 'https://github.com/owner/demo/issues/4#issuecomment-8',
};
const KEY = { owner: 'owner', repo: 'demo', number: '5' };

const prepareService = (answer: unknown) => {
  const fetchItem = vi.fn(async () => answer);

  return {
    fetchItem,
    service: new ItemService({ fetchItem } as unknown as QueueService),
  };
};

describe('ItemService', () => {
  it('returns the pull request, the counts of all files and the risky ones', async () => {
    const { fetchItem, service } = prepareService({
      repository: REPOSITORY,
      state: {
        kind: 'OPEN',
        pullRequest: PULL_REQUEST,
        reason: null,
        headReview: HEAD_REVIEW,
        storyReview: NO_REVIEW,
        riskyFileList: [RISKY_FILE],
        agentComment: AGENT_COMMENT,
      },
    });

    expect(await service.find(KEY)).toEqual({
      state: 'OPEN',
      repository: REPOSITORY,
      number: 5,
      title: 'title',
      url: 'https://github.com/owner/demo/pull/5',
      headSha: 'abc',
      reason: null,
      headReview: HEAD_REVIEW,
      storyReview: NO_REVIEW,
      fileCount: 2,
      lineCount: 7,
      riskyFileList: [
        {
          path: 'scripts/afk/a.mjs',
          previousPath: null,
          group: 'CODE',
          addedCount: 2,
          deletedCount: 1,
          patch: '@@ -1 +1 @@',
          url: 'https://github.com/owner/demo/blob/abc/scripts/afk/a.mjs',
        },
      ],
      agentComment: AGENT_COMMENT,
    });
    expect(fetchItem).toHaveBeenCalledWith({ owner: 'owner', name: 'demo', number: '5' });
  });

  it('returns the items of the review with their groups and proofs', async () => {
    const { service } = prepareService({
      repository: REPOSITORY,
      state: {
        kind: 'OPEN',
        pullRequest: PULL_REQUEST,
        reason: null,
        headReview: HEAD_REVIEW,
        storyReview: {
          state: 'LISTED',
          url: REVIEW_URL,
          itemList: [
            {
              id: 'B1',
              text: 'It works',
              status: 'done',
              evidenceList: ['src/a.ts:4'],
              testList: [],
              amendedBy: 'C1',
            },
          ],
        },
        riskyFileList: [],
      },
    });

    expect(await service.find(KEY)).toHaveProperty('storyReview', {
      state: 'LISTED',
      url: REVIEW_URL,
      itemList: [
        {
          id: 'B1',
          text: 'It works',
          status: 'done',
          note: null,
          group: 'REST',
          isClaim: false,
          proofList: [
            {
              kind: 'FILE',
              text: 'src/a.ts:4',
              place: {
                path: 'src/a.ts',
                startLine: 4,
                endLine: 4,
                url: 'https://github.com/owner/demo/blob/abc/src/a.ts#L4',
              },
            },
          ],
        },
      ],
    });
  });

  it.each([
    {
      name: 'that waits',
      parts: {
        reason: { code: 'AGENT_STOPPED', itemIdList: ['A1'], reportSentence: 'It stopped.' },
        waitingSince: '2026-12-24T10:01:00Z',
        pullRequest: { number: 5, title: 'title' },
        deviationList: [{ id: 'A1', text: null, reason: 'Why.' }],
        agentComment: AGENT_COMMENT,
      },
    },
    {
      name: 'that does not wait',
      parts: {
        reason: null,
        waitingSince: null,
        pullRequest: null,
        deviationList: [],
        agentComment: null,
      },
    },
  ])('returns an open issue $name, without its whole text', async ({ parts }) => {
    const issue = { number: 4, title: 'story', url: 'https://github.com/owner/demo/issues/4' };
    const { service } = prepareService({
      repository: REPOSITORY,
      state: { kind: 'OPEN_ISSUE', issue: { ...issue, body: 'text', commentList: [] }, ...parts },
    });

    expect(await service.find({ ...KEY, number: '4' })).toEqual({
      state: 'OPEN_ISSUE',
      repository: REPOSITORY,
      ...issue,
      ...parts,
    });
  });

  describe('of a merged pull request', () => {
    const MERGE_SHA = '6ac359535809a1bb5ac02feb70741d8b1225a4da';
    const prepareMerged = (state: object = {}, fileList: object[] = []) =>
      prepareService({
        repository: REPOSITORY,
        state: {
          kind: 'MERGED',
          pullRequest: {
            ...PULL_REQUEST,
            mergedAt: '2026-12-24T11:00:00Z',
            mergeCommitSha: MERGE_SHA,
            fileList,
          },
          reasonList: [],
          questionList: [],
          issueNumber: null,
          changedSpecList: [],
          isSeen: false,
          headReview: HEAD_REVIEW,
          storyReview: NO_REVIEW,
          ...state,
        },
      }).service;
    const QUIET_ITEM = {
      state: 'MERGED',
      repository: REPOSITORY,
      number: 5,
      title: 'title',
      url: 'https://github.com/owner/demo/pull/5',
      headSha: 'abc',
      mergedAt: '2026-12-24T11:00:00Z',
      fileCount: 0,
      lineCount: 0,
      reasonList: [],
      questionList: [],
      mergeCommitSha: MERGE_SHA,
      issueNumber: null,
      changedSpecList: [],
      isSeen: false,
      headReview: HEAD_REVIEW,
      storyReview: NO_REVIEW,
    };

    it('returns a quiet one', async () => {
      expect(await prepareMerged().find(KEY)).toEqual(QUIET_ITEM);
    });

    it('has the number of the issue that was created from its row', async () => {
      expect(await prepareMerged({ issueNumber: 13 }).find(KEY)).toEqual({
        ...QUIET_ITEM,
        issueNumber: 13,
      });
    });

    it('says that a seen one is seen', async () => {
      expect(await prepareMerged({ isSeen: true }).find(KEY)).toEqual({
        ...QUIET_ITEM,
        isSeen: true,
      });
    });

    it('returns the reasons, the questions, the specs and the review of the merged commit', async () => {
      const reasonList = [
        {
          code: 'QUESTION_NOT_ANSWERED',
          questionCount: 3,
          tickedCount: 1,
          firstQuestion: 'First?',
        },
        { code: 'DIFFERS_FROM_STORY', itemIdList: ['A2'] },
        { code: 'USER_CAN_NOTICE', capabilityList: ['categories', 'old'] },
      ];
      const questionList = [
        { text: 'First?', heading: null, key: 'a', isTicked: false, issueNumber: null },
        { text: 'Second?', heading: 'What a user sees', key: 'b', isTicked: true, issueNumber: 12 },
        {
          text: 'Third?',
          heading: 'In **Settings**',
          key: 'c',
          isTicked: false,
          issueNumber: null,
        },
      ];
      const service = prepareMerged({
        reasonList,
        questionList,
        changedSpecList: [
          { capability: 'categories', path: 'docs/specs/categories/spec.md' },
          { capability: 'old', path: 'docs/specs/settings/spec.md' },
        ],
        storyReview: {
          state: 'LISTED',
          url: REVIEW_URL,
          itemList: [
            {
              id: 'B1',
              text: 'It works',
              status: 'done',
              evidenceList: ['src/a.ts:4'],
              testList: [],
            },
            {
              id: 'A2',
              text: 'It is **fast**',
              status: 'deviated',
              note: 'It is slow',
              evidenceList: [],
              testList: [],
            },
          ],
        },
      });

      expect(await service.find(KEY)).toEqual({
        ...QUIET_ITEM,
        reasonList,
        questionList,
        changedSpecList: [
          {
            capability: 'categories',
            url: 'https://github.com/owner/demo/pull/5/files#diff-665b38eee73f738032db5f0674f551ab5927b5c97583c4ebec60e27cca8bb527',
          },
          {
            capability: 'old',
            url: 'https://github.com/owner/demo/pull/5/files#diff-a81f8e3f915aad220de4db5ed8dfe1f07c646e48749bc79960f01536af712ced',
          },
        ],
        storyReview: {
          state: 'LISTED',
          url: REVIEW_URL,
          itemList: [
            {
              id: 'A2',
              text: 'It is **fast**',
              status: 'deviated',
              note: 'It is slow',
              group: 'DEVIATED',
              isClaim: false,
              proofList: [],
            },
            {
              id: 'B1',
              text: 'It works',
              status: 'done',
              note: null,
              group: 'REST',
              isClaim: false,
              proofList: [
                {
                  kind: 'FILE',
                  text: 'src/a.ts:4',
                  place: {
                    path: 'src/a.ts',
                    startLine: 4,
                    endLine: 4,
                    url: 'https://github.com/owner/demo/blob/abc/src/a.ts#L4',
                  },
                },
              ],
            },
          ],
        },
      });
    });

    it.each([
      { name: 'every file has a count', fileList: [COUNTED, COUNTED], lineCount: 6 },
      { name: 'the last file has none', fileList: [COUNTED, NOT_COUNTED], lineCount: null },
      { name: 'the first file has none', fileList: [NOT_COUNTED, COUNTED], lineCount: null },
      { name: 'no file has one', fileList: [NOT_COUNTED, NOT_COUNTED], lineCount: null },
    ])('has the line count $lineCount when $name', async ({ fileList, lineCount }) => {
      expect(await prepareMerged({}, fileList).find(KEY)).toMatchObject({
        fileCount: 2,
        lineCount,
      });
    });
  });

  it.each([
    { name: 'an unknown number', answer: { repository: REPOSITORY }, repository: REPOSITORY },
    { name: 'a repository it does not read', answer: undefined, repository: null },
  ])('answers 404 with the state of the repository for $name', async ({ answer, repository }) => {
    const failure = await prepareService(answer)
      .service.find(KEY)
      .catch((error: unknown) => error);

    expect(failure).toBeInstanceOf(NotFoundException);
    expect((failure as NotFoundException).getResponse()).toEqual({
      code: 'ITEM_NOT_KNOWN',
      repository,
    });
  });
});
