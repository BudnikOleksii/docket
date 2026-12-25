import type { RepositoryRules } from './github-gateway';
import type { AfkConfig } from './github-response.schema';

/** For a repository that was never read: it has no items the rules could be used for. */
export const NO_RULES: RepositoryRules = {
  humanLoginList: [],
  labelNames: { approved: '', needsHuman: '', needsInput: '' },
  riskyPathList: [],
  branchPrefix: null,
};

export const prepareRepositoryRules = ({
  humans,
  labels: { approved, needsHuman, needsInput },
  riskyPaths,
  project,
}: AfkConfig): RepositoryRules => ({
  humanLoginList: humans,
  labelNames: { approved, needsHuman, needsInput },
  riskyPathList: riskyPaths,
  branchPrefix: project?.branchPrefix ?? null,
});
