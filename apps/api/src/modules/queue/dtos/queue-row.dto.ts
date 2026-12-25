import { ApiExtraModels, ApiProperty } from '@nestjs/swagger';

import type { ReasonDto } from '../../../shared/dtos/reason.dto';

import { REASON_DTO_LIST, REASON_LIST_SCHEMA } from '../../../shared/dtos/reason.dto';
import { QueuePullRequestDto } from './queue-pull-request.dto';

@ApiExtraModels(...REASON_DTO_LIST)
export class QueueRowDto extends QueuePullRequestDto {
  @ApiProperty(REASON_LIST_SCHEMA)
  reasonList!: ReasonDto[];
}
