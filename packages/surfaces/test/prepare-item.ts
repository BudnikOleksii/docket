import type {
  CheckedRepositoryDto,
  ItemNotKnownDto,
  ItemResponseDto,
  RiskyFileDto,
} from '@docket/core/src/api-contract/types.gen';

import { prepareRepository } from './prepare-queue';

export const prepareFile = (file: Partial<RiskyFileDto> = {}): RiskyFileDto => ({
  path: 'scripts/afk/a.mjs',
  previousPath: null,
  group: 'CODE',
  addedCount: 1,
  deletedCount: 0,
  patch: '@@ -0,0 +1 @@\n+first line',
  url: 'https://github.com/owner/supertool/blob/abc/scripts/afk/a.mjs',
  ...file,
});

/** It needs approval: one line in one file, and there are two other files. */
export const prepareItem = (item: Partial<ItemResponseDto> = {}): ItemResponseDto => ({
  repository: prepareRepository(),
  number: 229,
  title: 'fix(afk): carry out the comments',
  url: 'https://github.com/owner/supertool/pull/229',
  headSha: '0bf46d3116ff4eeddbb121e3c4e491e8f0200156',
  reason: {
    code: 'APPROVAL_NEEDED',
    riskyLineCount: 1,
    riskyKindList: ['AGENT_RULES'],
    riskyDirectoryList: [],
  },
  headReview: { state: 'PASSED', createdAt: '2026-12-24T12:17:17Z' },
  storyReview: {
    state: 'NO_STORY',
    url: 'https://github.com/owner/supertool/pull/229#issuecomment-1',
    itemList: [],
  },
  fileCount: 3,
  lineCount: 24,
  riskyFileList: [prepareFile()],
  ...item,
});

export const prepareNotKnown = (repository: CheckedRepositoryDto | null): ItemNotKnownDto => ({
  code: 'ITEM_NOT_KNOWN',
  repository,
});
