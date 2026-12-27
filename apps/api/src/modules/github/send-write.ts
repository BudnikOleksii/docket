import type { Octokit } from 'octokit';
import type { z } from 'zod';

import { REPOSITORY_FAILURE_CODE } from '@docket/config/src/repository/repository-failure-code';

import { convertToGitHubError, GitHubError } from './github-error';
import { NO_BODY } from './no-body';
import { replaceNullCharacters } from './replace-null-characters';

interface SendWriteOptions<T> {
  octokit: Octokit;
  requestTimeoutMs: number;
  request: { method: 'DELETE' | 'POST'; url: string; [parameter: string]: unknown };
  /** The only status that confirms the write. */
  expectedStatus: number;
  schema: z.ZodType<T>;
}

const NOT_FOUND = 404;

/** Throws nothing but `GitHubError`. */
export const sendWrite = async <T>({
  octokit,
  requestTimeoutMs,
  request,
  expectedStatus,
  schema,
}: SendWriteOptions<T>): Promise<T> => {
  try {
    const { status, data } = await octokit.request({
      ...request,
      request: { signal: AbortSignal.timeout(requestTimeoutMs) },
    });

    if (data === NO_BODY && status === expectedStatus) {
      throw new GitHubError({ code: REPOSITORY_FAILURE_CODE.GitHubNotAnswering, status });
    }

    const parsed = schema.safeParse(replaceNullCharacters(data));

    // The status is checked too, because octokit does not throw for a redirect.
    if (status !== expectedStatus || !parsed.success) {
      throw new GitHubError({ code: REPOSITORY_FAILURE_CODE.AnswerNotReadable, status });
    }

    return parsed.data;
  } catch (error) {
    throw error instanceof GitHubError ? error : convertToGitHubError(error);
  }
};

/** For something that was just read, so a 404 is about the rights of the token. */
export const replaceNotFound = (failure: GitHubError): GitHubError =>
  failure.status === NOT_FOUND
    ? new GitHubError({ code: REPOSITORY_FAILURE_CODE.AccessDenied, status: NOT_FOUND })
    : failure;
