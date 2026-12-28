/** Every issue of the repository. The address is the one of the pull request on GitHub. */
export const getIssueListUrl = (pullRequestUrl: string): string =>
  new URL('../issues', pullRequestUrl).href;

export const getIssueUrl = (pullRequestUrl: string, issueNumber: number): string =>
  new URL(`../issues/${issueNumber}`, pullRequestUrl).href;
