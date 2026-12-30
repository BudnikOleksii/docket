import type { ObjectValuesUnion } from '@docket/core/src/primitives/utility-types/object-values-union';

/** Can the token read everything that Docket needs of a repository. */
export const READING_STATE = {
  Works: 'WORKS',
  NoAccess: 'NO_ACCESS',
  NotKnown: 'NOT_KNOWN',
} as const;

export type ReadingState = ObjectValuesUnion<typeof READING_STATE>;
