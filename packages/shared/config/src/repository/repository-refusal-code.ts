import type { ObjectValuesUnion } from '@docket/core/src/primitives/utility-types/object-values-union';

/** Why the list of repositories was not changed. */
export const REPOSITORY_REFUSAL_CODE = {
  /** The repositories of recorded data cannot be changed. */
  RecordedData: 'RECORDED_DATA',
  /** Maybe under another name. */
  AlreadyListed: 'ALREADY_LISTED',
  GitHubFailed: 'GITHUB_FAILED',
} as const;

export type RepositoryRefusalCode = ObjectValuesUnion<typeof REPOSITORY_REFUSAL_CODE>;
