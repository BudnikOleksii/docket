import type { ObjectValuesUnion } from '@docket/core/src/primitives/utility-types/object-values-union';

import { SEEN_REFUSAL_CODE } from './seen-refusal-code';

export const ISSUE_REFUSAL_CODE = {
  ...SEEN_REFUSAL_CODE,
  /** The question, or the row, has an issue already. */
  IssueExists: 'ISSUE_EXISTS',
  GitHubFailed: 'GITHUB_FAILED',
  /** The issue exists on GitHub, and Docket could not keep its number. */
  NotStored: 'NOT_STORED',
} as const;

export type IssueRefusalCode = ObjectValuesUnion<typeof ISSUE_REFUSAL_CODE>;
