import type { ObjectValuesUnion } from '@docket/core/src/primitives/utility-types/object-values-union';

/** In the order in which the page shows them. */
export const REVIEW_ITEM_GROUP = {
  Deviated: 'DEVIATED',
  /** Partial, missing or unclear. */
  Open: 'OPEN',
  Claim: 'CLAIM',
  Rest: 'REST',
} as const;

export type ReviewItemGroup = ObjectValuesUnion<typeof REVIEW_ITEM_GROUP>;
