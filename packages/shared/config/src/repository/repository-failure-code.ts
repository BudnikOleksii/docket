import type { ObjectValuesUnion } from '@docket/core/src/primitives/utility-types/object-values-union';

export const REPOSITORY_FAILURE_CODE = {
  GitHubNotAnswering: 'GITHUB_NOT_ANSWERING',
  TokenRefused: 'TOKEN_REFUSED',
  LimitReached: 'LIMIT_REACHED',
  AccessDenied: 'ACCESS_DENIED',
  ConfigNotReadable: 'CONFIG_NOT_READABLE',
  AnswerNotReadable: 'ANSWER_NOT_READABLE',
} as const;

export type RepositoryFailureCode = ObjectValuesUnion<typeof REPOSITORY_FAILURE_CODE>;
