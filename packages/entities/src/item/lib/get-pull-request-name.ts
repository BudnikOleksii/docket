interface PullRequest {
  repository: { name: string };
  number: number;
}

/** What tells a pull request from the others of the queue. */
export const getPullRequestName = (
  { repository, number }: PullRequest,
  isRepositoryShown: boolean,
): string => (isRepositoryShown ? `${repository.name} #${number}` : `#${number}`);
