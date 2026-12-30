import type { ObjectValuesUnion } from '@docket/core/src/primitives/utility-types/object-values-union';

/** Never that it works: only a write could show it, and Docket sends none to find out. */
export const WRITING_STATE = {
  NoAccess: 'NO_ACCESS',
  NotKnown: 'NOT_KNOWN',
} as const;

export type WritingState = ObjectValuesUnion<typeof WRITING_STATE>;
