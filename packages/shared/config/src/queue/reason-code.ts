import type { ObjectValuesUnion } from '@docket/core/src/primitives/utility-types/object-values-union';

export const REASON_CODE = {
  QuestionNotAnswered: 'QUESTION_NOT_ANSWERED',
  DiffersFromStory: 'DIFFERS_FROM_STORY',
  ReviewNotReadable: 'REVIEW_NOT_READABLE',
  MergedPastReview: 'MERGED_PAST_REVIEW',
  UserCanNotice: 'USER_CAN_NOTICE',
} as const;

export type ReasonCode = ObjectValuesUnion<typeof REASON_CODE>;
