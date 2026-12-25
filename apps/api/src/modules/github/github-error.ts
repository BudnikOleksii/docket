import { RequestError } from 'octokit';

import type { RepositoryFailureCode } from '@docket/config/src/repository/repository-failure-code';
import { REPOSITORY_FAILURE_CODE } from '@docket/config/src/repository/repository-failure-code';

interface GitHubErrorOptions {
  code: RepositoryFailureCode;
  status?: number | undefined;
  limitEndsAt?: Date | undefined;
}

type HeaderByName = Partial<Record<string, string | number>>;

const HTTP_STATUS = {
  Unauthorized: 401,
  Forbidden: 403,
  TooManyRequests: 429,
  ServerError: 500,
} as const;

const SECOND_MS = 1000;
const PAUSE_WITHOUT_END_MS = 60_000;
const NO_REQUESTS_LEFT = '0';
const SECONDS_PATTERN = /^\d{1,10}$/u;
const RATE_LIMIT_PATTERN = /rate limit/iu;

/** Its message never has text of GitHub or of the network, because that may repeat the token. */
export class GitHubError extends Error {
  readonly code: RepositoryFailureCode;

  readonly status: number | undefined;

  readonly limitEndsAt: Date | undefined;

  constructor({ code, status, limitEndsAt }: GitHubErrorOptions) {
    super(code);
    this.name = 'GitHubError';
    this.code = code;
    this.status = status;
    this.limitEndsAt = limitEndsAt;
  }
}

const parseSeconds = (value: string | number | undefined): number | undefined => {
  const text = String(value ?? '');

  return SECONDS_PATTERN.test(text) ? Number(text) * SECOND_MS : undefined;
};

const checkHasNoRequestsLeft = (headers: HeaderByName): boolean =>
  String(headers['x-ratelimit-remaining']) === NO_REQUESTS_LEFT;

const checkIsLimit = ({ status, message, response }: RequestError): boolean =>
  status === HTTP_STATUS.TooManyRequests ||
  (status === HTTP_STATUS.Forbidden &&
    (checkHasNoRequestsLeft(response?.headers ?? {}) ||
      response?.headers['retry-after'] !== undefined ||
      RATE_LIMIT_PATTERN.test(message)));

const getLimitEndsAt = (headers: HeaderByName): Date => {
  const now = Date.now();
  const retryAfterMs = parseSeconds(headers['retry-after']);
  const resetTime = checkHasNoRequestsLeft(headers)
    ? parseSeconds(headers['x-ratelimit-reset'])
    : undefined;

  return new Date(
    retryAfterMs === undefined ? (resetTime ?? now + PAUSE_WITHOUT_END_MS) : now + retryAfterMs,
  );
};

const getFailureCode = (error: RequestError): RepositoryFailureCode => {
  if (error.response === undefined || error.status >= HTTP_STATUS.ServerError) {
    return REPOSITORY_FAILURE_CODE.GitHubNotAnswering;
  }

  if (checkIsLimit(error)) {
    return REPOSITORY_FAILURE_CODE.LimitReached;
  }

  if (error.status === HTTP_STATUS.Unauthorized) {
    return REPOSITORY_FAILURE_CODE.TokenRefused;
  }

  return error.status === HTTP_STATUS.Forbidden
    ? REPOSITORY_FAILURE_CODE.AccessDenied
    : REPOSITORY_FAILURE_CODE.AnswerNotReadable;
};

export const convertToGitHubError = (error: unknown): GitHubError => {
  if (!(error instanceof RequestError)) {
    return new GitHubError({ code: REPOSITORY_FAILURE_CODE.GitHubNotAnswering });
  }

  const code = getFailureCode(error);

  return new GitHubError({
    code,
    status: error.response?.status,
    limitEndsAt:
      code === REPOSITORY_FAILURE_CODE.LimitReached
        ? getLimitEndsAt(error.response?.headers ?? {})
        : undefined,
  });
};
