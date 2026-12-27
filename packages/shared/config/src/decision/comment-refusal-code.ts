import type { ObjectValuesUnion } from '@docket/core/src/primitives/utility-types/object-values-union';

import { ITEM_ERROR_CODE } from '../item/item-error-code';

export const COMMENT_REFUSAL_CODE = {
  ...ITEM_ERROR_CODE,
  Closed: 'CLOSED',
  /** The label of a pull request is not removed. */
  NotAnIssue: 'NOT_AN_ISSUE',
  /** The label is newer than the last comment of the owner. */
  NotAnswered: 'NOT_ANSWERED',
  /** It is posted, but its author is not in `humans`. */
  CommentNotValid: 'COMMENT_NOT_VALID',
  GitHubFailed: 'GITHUB_FAILED',
} as const;

export type CommentRefusalCode = ObjectValuesUnion<typeof COMMENT_REFUSAL_CODE>;
