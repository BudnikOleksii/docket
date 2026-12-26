import type { ObjectValuesUnion } from '@docket/core/src/primitives/utility-types/object-values-union';

import { ITEM_ERROR_CODE } from '../item/item-error-code';

export const APPROVAL_REFUSAL_CODE = {
  ...ITEM_ERROR_CODE,
  HeadMoved: 'HEAD_MOVED',
  Closed: 'CLOSED',
  NotReviewed: 'NOT_REVIEWED',
  NothingToApprove: 'NOTHING_TO_APPROVE',
  ApprovalNotValid: 'APPROVAL_NOT_VALID',
  GitHubFailed: 'GITHUB_FAILED',
} as const;

export type ApprovalRefusalCode = ObjectValuesUnion<typeof APPROVAL_REFUSAL_CODE>;
