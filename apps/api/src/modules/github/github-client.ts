import type { Octokit } from 'octokit';
import type { z } from 'zod';

import { RequestError } from 'octokit';

import { REPOSITORY_FAILURE_CODE } from '@docket/config/src/repository/repository-failure-code';

import type { AnswerTarget } from './answer-target';
import type { IssueTarget } from './issue-target';
import type { LabelTarget } from './label-target';
import type { StoredAnswer } from './stored-answer.schema';

import { AnswerClient } from './answer-client';
import { createOctokit } from './create-octokit';
import { convertToGitHubError, GitHubError } from './github-error';
import { IssueClient } from './issue-client';
import { LabelClient } from './label-client';
import { NO_BODY } from './no-body';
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

const checkIsNotModified = (error: unknown): boolean =>
  error instanceof RequestError && error.status === NOT_MODIFIED;

const parseAnswer = <T>(
  { data, headers, status }: OctokitResponse,
  schema: z.ZodType<T>,
): StoredAnswer<T> => {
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

  private readonly options: GitHubClientOptions;

  constructor(options: GitHubClientOptions) {
    const { token, baseUrl } = options;
    this.octokit = createOctokit({ token, baseUrl });
    this.options = options;
  }

  /** For one approval. Throws a `GitHubError` when the name of the label cannot be in an address. */
  createLabelClient(target: LabelTarget): LabelClient {
    return new LabelClient({ ...this.options, target });
  }

  /** For one answer; the rest is as for an approval. */
  createAnswerClient(target: AnswerTarget): AnswerClient {
    return new AnswerClient({ ...this.options, target });
  }

  /** For one new issue. */
  createIssueClient(target: IssueTarget): IssueClient {
    return new IssueClient({ ...this.options, target });
  }

  /** Throws nothing but `GitHubError`. */
  async fetchAnswer<T>(options: FetchAnswerOptions<T>): Promise<StoredAnswer<T>> {
    const { path, schema, stored, signal } = options;

    try {
      const response = await this.octokit.request({
        method: 'GET',
        url: path,
        headers: typeof stored?.etag === 'string' ? { 'if-none-match': stored.etag } : {},
        request: {
          signal: AbortSignal.any([signal, AbortSignal.timeout(this.options.requestTimeoutMs)]),
        },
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
