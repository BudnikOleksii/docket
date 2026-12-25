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
const KEY = { owner: 'owner', repo: 'demo', number: '5' };

const prepareService = (answer: unknown) => {
  const fetchPullRequest = vi.fn(async () => answer);

  return {
    fetchPullRequest,
    service: new ItemService({ fetchPullRequest } as unknown as QueueService),
  };
};

describe('ItemService', () => {
  it('returns the pull request, the counts of all files and the risky ones', async () => {
    const { fetchPullRequest, service } = prepareService({
      repository: REPOSITORY,
      state: {
        pullRequest: PULL_REQUEST,
        reason: null,
        headReview: HEAD_REVIEW,
        storyReview: NO_REVIEW,
        riskyFileList: [RISKY_FILE],
      },
    });

    expect(await service.find(KEY)).toEqual({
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
    });
    expect(fetchPullRequest).toHaveBeenCalledWith({ owner: 'owner', name: 'demo', number: '5' });
  });

  it('returns the items of the review with their groups and proofs', async () => {
    const { service } = prepareService({
      repository: REPOSITORY,
      state: {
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
    const { storyReview } = await service.find(KEY);

    expect(storyReview).toEqual({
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
