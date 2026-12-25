import type { AfkConfig, Issue, OpenPull } from './github-response.schema';

import { checkIsFromFork } from './check-is-from-fork';

interface CheckIsPullOfIssueOptions {
  pull: OpenPull;
  issue: Issue;
  config: AfkConfig;
}

export const checkIsPullOfIssue = ({ pull, issue, config }: CheckIsPullOfIssueOptions): boolean => {
  const branchPrefix = config.project?.branchPrefix;

  return (
    branchPrefix !== undefined &&
    !checkIsFromFork(pull) &&
    pull.head.ref.startsWith(`${branchPrefix}${issue.number}/`)
  );
};
