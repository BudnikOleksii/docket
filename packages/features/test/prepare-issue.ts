import type {
  CommentRefusalDto,
  OpenIssueResponseDto,
} from '@docket/core/src/api-contract/types.gen';

export const ISSUE_URL = 'https://github.com/owner/supertool/issues/230';

export const STOPPED: OpenIssueResponseDto['reason'] = {
  code: 'AGENT_STOPPED',
  itemIdList: ['A2'],
  reportSentence: null,
};

/** The agent stopped on it. */
export const prepareIssue = (issue: Partial<OpenIssueResponseDto> = {}): OpenIssueResponseDto => ({
  state: 'OPEN_ISSUE',
  repository: {
    owner: 'owner',
    name: 'supertool',
    readAt: '2026-12-24T13:00:00Z',
    failure: null,
  },
  number: 230,
  title: 'The import screen reads well on a phone',
  url: ISSUE_URL,
  reason: STOPPED,
  waitingSince: '2026-12-24T12:41:38Z',
  pullRequest: null,
  deviationList: [],
  agentComment: null,
  ...issue,
});

/** The comment is posted and the label is still there. */
export const prepareCommentRefusal = (
  refusal: Partial<CommentRefusalDto> = {},
): CommentRefusalDto => ({
  code: 'GITHUB_FAILED',
  commentState: 'POSTED',
  labelState: 'SET',
  gitHubFailureCode: 'ACCESS_DENIED',
  ...refusal,
});
