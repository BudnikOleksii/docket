import type {
  ApprovalRefusalDto,
  CheckedRepositoryDto,
  ItemResponseDto,
  MergedItemResponseDto,
} from '@docket/core/src/api-contract/types.gen';

export const READ_SHA = '0bf46d3116ff4eeddbb121e3c4e491e8f0200156';
export const NEW_SHA = '3b279fed0b6ebc22c2717bf536ba5bdfdfe17382';
export const PULL_REQUEST_URL = 'https://github.com/owner/supertool/pull/229';

const REPOSITORY: CheckedRepositoryDto = {
  owner: 'owner',
  name: 'supertool',
  readAt: '2026-12-24T13:00:00Z',
  failure: null,
};

const NO_STORY = { state: 'NO_STORY', url: null, itemList: [] } as const;

export const PASSED = { state: 'PASSED', createdAt: '2026-12-24T12:17:17Z' } as const;

export const NOT_ANSWERING: CheckedRepositoryDto = {
  ...REPOSITORY,
  failure: { code: 'GITHUB_NOT_ANSWERING', since: '2026-12-24T12:57:00Z', limitEndsAt: null },
};

/** It needs approval. */
export const preparePullRequest = (item: Partial<ItemResponseDto> = {}): ItemResponseDto => ({
  state: 'OPEN',
  repository: REPOSITORY,
  number: 229,
  title: 'fix(afk): carry out the comments',
  url: PULL_REQUEST_URL,
  headSha: READ_SHA,
  reason: {
    code: 'APPROVAL_NEEDED',
    riskyLineCount: 1,
    riskyKindList: ['AGENT_RULES'],
    riskyDirectoryList: [],
  },
  headReview: PASSED,
  storyReview: { ...NO_STORY, itemList: [] },
  fileCount: 3,
  lineCount: 24,
  riskyFileList: [],
  agentComment: null,
  ...item,
});

export const prepareMerged = (): MergedItemResponseDto => ({
  state: 'MERGED',
  repository: REPOSITORY,
  number: 229,
  title: 'fix(afk): carry out the comments',
  url: PULL_REQUEST_URL,
  headSha: NEW_SHA,
  mergedAt: '2026-12-24T13:01:00Z',
  mergeCommitSha: null,
  fileCount: 3,
  lineCount: 24,
  reasonList: [],
  questionList: [],
  issueNumber: null,
  changedSpecList: [],
  isSeen: false,
  headReview: null,
  storyReview: { ...NO_STORY, itemList: [] },
});

export const prepareRefusal = (refusal: Partial<ApprovalRefusalDto> = {}): ApprovalRefusalDto => ({
  code: 'GITHUB_FAILED',
  headSha: READ_SHA,
  labelState: 'NOT_SET',
  gitHubFailureCode: 'GITHUB_NOT_ANSWERING',
  ...refusal,
});

export const prepareMoved = (refusal: Partial<ApprovalRefusalDto> = {}): ApprovalRefusalDto =>
  prepareRefusal({ code: 'HEAD_MOVED', headSha: NEW_SHA, gitHubFailureCode: null, ...refusal });
