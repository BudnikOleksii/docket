import type { ObjectValuesUnion } from '@docket/core/src/primitives/utility-types/object-values-union';

export const HEAD_REVIEW_STATE = {
  Passed: 'PASSED',
  ChangesRequested: 'CHANGES_REQUESTED',
  /** Its verdict is not known. */
  NotReadable: 'NOT_READABLE',
} as const;

export type HeadReviewState = ObjectValuesUnion<typeof HEAD_REVIEW_STATE>;
