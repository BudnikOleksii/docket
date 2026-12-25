import { ApiExtraModels, ApiProperty, getSchemaPath } from '@nestjs/swagger';

import { WAITING_REASON_CODE } from '@docket/config/src/queue/waiting-reason-code';

import type { WaitingReasonDto } from './waiting-reason.dto';

import { QueueRepositoryDto } from './queue-pull-request.dto';
import {
  AgentStoppedReasonDto,
  ApprovalNeededReasonDto,
  DeviationToAcceptReasonDto,
  QuestionToAnswerReasonDto,
} from './waiting-reason.dto';

const REASON_SCHEMA_PATH_BY_CODE = {
  [WAITING_REASON_CODE.ApprovalNeeded]: getSchemaPath(ApprovalNeededReasonDto),
  [WAITING_REASON_CODE.DeviationToAccept]: getSchemaPath(DeviationToAcceptReasonDto),
  [WAITING_REASON_CODE.AgentStopped]: getSchemaPath(AgentStoppedReasonDto),
  [WAITING_REASON_CODE.QuestionToAnswer]: getSchemaPath(QuestionToAnswerReasonDto),
};

@ApiExtraModels(
  ApprovalNeededReasonDto,
  DeviationToAcceptReasonDto,
  AgentStoppedReasonDto,
  QuestionToAnswerReasonDto,
)
export class WaitingItemDto {
  @ApiProperty({ type: QueueRepositoryDto })
  repository!: QueueRepositoryDto;

  @ApiProperty({ type: 'integer' })
  number!: number;

  @ApiProperty({ type: String })
  title!: string;

  @ApiProperty({ type: String, description: 'The address on GitHub' })
  url!: string;

  @ApiProperty({ type: String, format: 'date-time', description: 'When the reason began' })
  waitingSince!: string;

  @ApiProperty({
    oneOf: Object.values(REASON_SCHEMA_PATH_BY_CODE).map(($ref) => ({ $ref })),
    discriminator: { propertyName: 'code', mapping: REASON_SCHEMA_PATH_BY_CODE },
  })
  reason!: WaitingReasonDto;
}
