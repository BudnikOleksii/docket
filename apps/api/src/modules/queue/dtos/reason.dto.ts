import { ApiProperty } from '@nestjs/swagger';

import { REASON_CODE } from '@docket/config/src/queue/reason-code';

export class QuestionNotAnsweredReasonDto {
  @ApiProperty({ type: String, enum: [REASON_CODE.QuestionNotAnswered] })
  code!: typeof REASON_CODE.QuestionNotAnswered;

  @ApiProperty({ type: 'integer' })
  questionCount!: number;

  @ApiProperty({ type: String, description: 'Raw Markdown of the pull request' })
  firstQuestion!: string;
}

export class DiffersFromStoryReasonDto {
  @ApiProperty({ type: String, enum: [REASON_CODE.DiffersFromStory] })
  code!: typeof REASON_CODE.DiffersFromStory;

  @ApiProperty({ type: [String] })
  itemIdList!: string[];
}

export class ReviewNotReadableReasonDto {
  @ApiProperty({ type: String, enum: [REASON_CODE.ReviewNotReadable] })
  code!: typeof REASON_CODE.ReviewNotReadable;
}

export class MergedPastReviewReasonDto {
  @ApiProperty({ type: String, enum: [REASON_CODE.MergedPastReview] })
  code!: typeof REASON_CODE.MergedPastReview;
}

export class UserCanNoticeReasonDto {
  @ApiProperty({ type: String, enum: [REASON_CODE.UserCanNotice] })
  code!: typeof REASON_CODE.UserCanNotice;

  @ApiProperty({ type: [String] })
  capabilityList!: string[];
}

export type ReasonDto =
  | QuestionNotAnsweredReasonDto
  | DiffersFromStoryReasonDto
  | ReviewNotReadableReasonDto
  | MergedPastReviewReasonDto
  | UserCanNoticeReasonDto;
