import type {
  AgentCommentDto,
  CheckedRepositoryDto,
  ItemNotKnownDto,
  ItemResponseDto,
  MergedItemResponseDto,
  OpenIssueResponseDto,
  ProofDto,
  ReviewItemDto,
  RiskyFileDto,
  StoryReviewDto,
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

export const REVIEW_URL = 'https://github.com/owner/supertool/pull/229#issuecomment-1';

export const PLACE_URL = 'https://github.com/owner/supertool/blob/abc/src/a.ts#L4-L9';

export const prepareProof = (kind: ProofDto['kind'], text: string = kind): ProofDto => ({
  kind,
  text,
  place: null,
});

export const preparePlace = (): ProofDto => ({
  ...prepareProof('FILE', 'src/a.ts:4-9'),
  place: { path: 'src/a.ts', startLine: 4, endLine: 9, url: PLACE_URL },
});

/** It is done and a place in a file shows it. */
export const prepareReviewItem = (item: Partial<ReviewItemDto> = {}): ReviewItemDto => ({
  id: 'B1',
  text: 'A size and its unit stay on one line.',
  status: 'done',
  note: null,
  group: 'REST',
  isClaim: false,
  proofList: [preparePlace()],
  ...item,
});

export const MARKED_PLACE_COUNT = 5;

/** It has a hidden character in each of its texts. */
export const prepareMarkedReviewItem = (item: Partial<ReviewItemDto> = {}): ReviewItemDto =>
  prepareReviewItem({
    id: 'B\u200B1',
    text: 'text\u200B',
    note: 'note\u200B',
    proofList: [
      { ...preparePlace(), text: 'src/a\u200B.ts:4-9' },
      prepareProof('OTHER', 'proof\u200B'),
    ],
    ...item,
  });

export const prepareStoryReview = (itemList: ReviewItemDto[]): StoryReviewDto => ({
  state: 'LISTED',
  url: REVIEW_URL,
  itemList,
});

/** It needs approval: one line in one file, and there are two other files. */
export const prepareItem = (item: Partial<ItemResponseDto> = {}): ItemResponseDto => ({
  state: 'OPEN',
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
    url: REVIEW_URL,
    itemList: [],
  },
  fileCount: 3,
  lineCount: 24,
  riskyFileList: [prepareFile()],
  agentComment: null,
  ...item,
});

/** A quiet one: it has no reason. */
export const prepareMergedItem = (
  item: Partial<MergedItemResponseDto> = {},
): MergedItemResponseDto => ({
  state: 'MERGED',
  repository: prepareRepository(),
  number: 229,
  title: 'fix(afk): carry out the comments',
  url: 'https://github.com/owner/supertool/pull/229',
  headSha: '0bf46d3116ff4eeddbb121e3c4e491e8f0200156',
  mergedAt: '2026-12-24T13:01:00Z',
  mergeCommitSha: null,
  fileCount: 3,
  lineCount: 24,
  reasonList: [],
  questionList: [],
  issueNumber: null,
  changedSpecList: [],
  isSeen: false,
  headReview: { state: 'PASSED', createdAt: '2026-12-24T12:17:17Z' },
  storyReview: { state: 'NO_STORY', url: REVIEW_URL, itemList: [] },
  ...item,
});

export const COMMENT_URL = 'https://github.com/owner/supertool/issues/230#issuecomment-2';

export const prepareAgentComment = (text = 'The whole comment.'): AgentCommentDto => ({
  text,
  createdAt: '2026-12-24T12:41:38Z',
  url: COMMENT_URL,
});

/** It does not wait, and nothing was found for it. */
export const prepareOpenIssue = (
  issue: Partial<OpenIssueResponseDto> = {},
): OpenIssueResponseDto => ({
  state: 'OPEN_ISSUE',
  repository: prepareRepository(),
  number: 230,
  title: 'The import screen reads well on a phone',
  url: 'https://github.com/owner/supertool/issues/230',
  reason: null,
  waitingSince: null,
  pullRequest: null,
  deviationList: [],
  agentComment: null,
  ...issue,
});

export const prepareNotKnown = (repository: CheckedRepositoryDto | null): ItemNotKnownDto => ({
  code: 'ITEM_NOT_KNOWN',
  repository,
});
