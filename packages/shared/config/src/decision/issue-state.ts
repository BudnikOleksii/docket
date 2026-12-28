import type { ObjectValuesUnion } from '@docket/core/src/primitives/utility-types/object-values-union';

/** What one request did with the issue. */
export const ISSUE_STATE = {
  Created: 'CREATED',
  NotCreated: 'NOT_CREATED',
  NotKnown: 'NOT_KNOWN',
} as const;

export type IssueState = ObjectValuesUnion<typeof ISSUE_STATE>;
