import type { ObjectValuesUnion } from '@docket/core/src/primitives/utility-types/object-values-union';

/** What one request did with the comment. */
export const COMMENT_STATE = {
  Posted: 'POSTED',
  NotPosted: 'NOT_POSTED',
  NotKnown: 'NOT_KNOWN',
} as const;

export type CommentState = ObjectValuesUnion<typeof COMMENT_STATE>;
