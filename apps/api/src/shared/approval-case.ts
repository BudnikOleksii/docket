import type { ObjectValuesUnion } from '@docket/core/src/primitives/utility-types/object-values-union';

/** What an approval of an open pull request would mean now. */
export const APPROVAL_CASE = {
  Nothing: 'NOTHING',
  NotReviewed: 'NOT_REVIEWED',
  Approved: 'APPROVED',
  Needed: 'NEEDED',
} as const;

export type ApprovalCase = ObjectValuesUnion<typeof APPROVAL_CASE>;
