import type { ObjectValuesUnion } from '@docket/core/src/primitives/utility-types/object-values-union';

/** In the order in which the page shows them. */
export const RISKY_FILE_GROUP = {
  Rules: 'RULES',
  Code: 'CODE',
  Tests: 'TESTS',
} as const;

export type RiskyFileGroup = ObjectValuesUnion<typeof RISKY_FILE_GROUP>;
