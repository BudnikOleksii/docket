import type { ObjectValuesUnion } from '@docket/core/src/primitives/utility-types/object-values-union';

export const STORY_REVIEW_STATE = {
  /** The head commit has none. */
  NoReview: 'NO_REVIEW',
  /** The review belongs to no story. */
  NoStory: 'NO_STORY',
  /** Its data or its verdict is not known. */
  NotReadable: 'NOT_READABLE',
  Listed: 'LISTED',
} as const;

export type StoryReviewState = ObjectValuesUnion<typeof STORY_REVIEW_STATE>;
