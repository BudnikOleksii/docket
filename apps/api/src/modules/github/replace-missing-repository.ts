import { REPOSITORY_FAILURE_CODE } from '@docket/config/src/repository/repository-failure-code';

import { GitHubError } from './github-error';

const NOT_FOUND = 404;

/** For the first request about a repository: a 404 means that the token cannot see it. */
export const replaceMissingRepository = (failure: GitHubError): GitHubError =>
  failure.status === NOT_FOUND
    ? new GitHubError({ code: REPOSITORY_FAILURE_CODE.AccessDenied, status: NOT_FOUND })
    : failure;
