import type { OpenIssue, OpenPullRequest, RepositoryItems } from './queue-input.types';

const checkIsPullRequestOf = (
  { isFromFork, branch }: OpenPullRequest,
  { number }: OpenIssue,
  branchPrefix: string | null,
): boolean =>
  branchPrefix !== null && !isFromFork && branch.startsWith(`${branchPrefix}${number}/`);

export const findStory = (
  pullRequest: OpenPullRequest,
  { openIssueList, branchPrefix }: RepositoryItems,
): OpenIssue | undefined =>
  openIssueList.find((issue) => checkIsPullRequestOf(pullRequest, issue, branchPrefix));

export const getPullRequestListOf = (
  issue: OpenIssue,
  { openPullRequestList, branchPrefix }: RepositoryItems,
): OpenPullRequest[] =>
  openPullRequestList.filter((pullRequest) =>
    checkIsPullRequestOf(pullRequest, issue, branchPrefix),
  );
