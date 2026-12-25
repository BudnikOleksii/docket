import type { Octokit } from 'octokit';
import type { z } from 'zod';

import { RequestError } from 'octokit';

import { REPOSITORY_FAILURE_CODE } from '@docket/config/src/repository/repository-failure-code';

import type { StoredAnswer } from './stored-answer.schema';

import { createOctokit } from './create-octokit';
import { convertToGitHubError, GitHubError } from './github-error';
import { replaceNullCharacters } from './replace-null-characters';

type OctokitResponse = Awaited<ReturnType<Octokit['request']>>;

interface GitHubClientOptions {
  token: string;
  baseUrl: string;
  requestTimeoutMs: number;
}

interface FetchAnswerOptions<T> {
  path: string;
  schema: z.ZodType<T>;
  stored: StoredAnswer<T> | undefined;
  signal: AbortSignal;
}

const NOT_MODIFIED = 304;
const NEXT_LINK_PATTERN = /;\s*rel="next"/u;
const NO_BODY = '';

const checkIsNotModified = (error: unknown): boolean =>
  error instanceof RequestError && error.status === NOT_MODIFIED;

const parseAnswer = <T>(
  { data, headers, status }: OctokitResponse,
  schema: z.ZodType<T>,
): StoredAnswer<T> => {
  // An empty text is what octokit gives when the connection breaks inside the body.
  if (data === NO_BODY) {
    throw new GitHubError({ code: REPOSITORY_FAILURE_CODE.GitHubNotAnswering, status });
  }

  const parsed = schema.safeParse(replaceNullCharacters(data));

  if (!parsed.success) {
    throw new GitHubError({ code: REPOSITORY_FAILURE_CODE.AnswerNotReadable, status });
  }

  return {
    etag: headers.etag ?? null,
    hasNextPage: NEXT_LINK_PATTERN.test(headers.link ?? ''),
    data: parsed.data,
  };
};

export class GitHubClient {
  private readonly octokit: Octokit;

  private readonly requestTimeoutMs: number;

  constructor({ token, baseUrl, requestTimeoutMs }: GitHubClientOptions) {
    this.octokit = createOctokit({ token, baseUrl });
    this.requestTimeoutMs = requestTimeoutMs;
  }

  /** Throws nothing but `GitHubError`. */
  async fetchAnswer<T>(options: FetchAnswerOptions<T>): Promise<StoredAnswer<T>> {
    const { path, schema, stored, signal } = options;

    try {
      const response = await this.octokit.request({
        method: 'GET',
        url: path,
        headers: typeof stored?.etag === 'string' ? { 'if-none-match': stored.etag } : {},
        request: { signal: AbortSignal.any([signal, AbortSignal.timeout(this.requestTimeoutMs)]) },
      });

      return parseAnswer(response, schema);
    } catch (error) {
      if (stored !== undefined && checkIsNotModified(error)) {
        return stored;
      }

      throw error instanceof GitHubError ? error : convertToGitHubError(error);
    }
  }
}
