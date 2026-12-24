import { ApiExtraModels, ApiProperty, getSchemaPath } from '@nestjs/swagger';

import { REASON_CODE } from '@docket/config/src/queue/reason-code';

import type { ReasonDto } from './reason.dto';

import { QueuePullRequestDto } from './queue-pull-request.dto';
import {
  DiffersFromStoryReasonDto,
  MergedPastReviewReasonDto,
  QuestionNotAnsweredReasonDto,
  ReviewNotReadableReasonDto,
  UserCanNoticeReasonDto,
} from './reason.dto';

const REASON_SCHEMA_PATH_BY_CODE = {
  [REASON_CODE.QuestionNotAnswered]: getSchemaPath(QuestionNotAnsweredReasonDto),
  [REASON_CODE.DiffersFromStory]: getSchemaPath(DiffersFromStoryReasonDto),
  [REASON_CODE.ReviewNotReadable]: getSchemaPath(ReviewNotReadableReasonDto),
  [REASON_CODE.MergedPastReview]: getSchemaPath(MergedPastReviewReasonDto),
  [REASON_CODE.UserCanNotice]: getSchemaPath(UserCanNoticeReasonDto),
};

@ApiExtraModels(
  QuestionNotAnsweredReasonDto,
  DiffersFromStoryReasonDto,
  ReviewNotReadableReasonDto,
  MergedPastReviewReasonDto,
  UserCanNoticeReasonDto,
)
export class QueueRowDto extends QueuePullRequestDto {
  @ApiProperty({
    type: 'array',
    items: {
      oneOf: Object.values(REASON_SCHEMA_PATH_BY_CODE).map(($ref) => ({ $ref })),
      discriminator: { propertyName: 'code', mapping: REASON_SCHEMA_PATH_BY_CODE },
    },
  })
  reasonList!: ReasonDto[];
}
