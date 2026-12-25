import type { ObjectValuesUnion } from '@docket/core/src/primitives/utility-types/object-values-union';

/** The values of `scripts/afk/story-review.mjs`. */
export const REVIEW_ITEM_STATUS = {
  Done: 'done',
  Partial: 'partial',
  Missing: 'missing',
  Unclear: 'unclear',
  Deviated: 'deviated',
  NotARequirement: 'not-a-requirement',
} as const;

export type ReviewItemStatus = ObjectValuesUnion<typeof REVIEW_ITEM_STATUS>;
