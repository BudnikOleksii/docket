import type { ObjectValuesUnion } from '@docket/core/src/primitives/utility-types/object-values-union';

/** Is the label on the pull request now, whether it counts or not. */
export const LABEL_STATE = {
  Set: 'SET',
  NotSet: 'NOT_SET',
  NotKnown: 'NOT_KNOWN',
} as const;

export type LabelState = ObjectValuesUnion<typeof LABEL_STATE>;
