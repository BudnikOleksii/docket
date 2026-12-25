import { ApiExtraModels, ApiProperty } from '@nestjs/swagger';

import type { WaitingReasonDto } from '../../../shared/dtos/waiting-reason.dto';

import { QueueRepositoryDto } from '../../../shared/dtos/queue-repository.dto';
import {
  WAITING_REASON_DTO_LIST,
  WAITING_REASON_SCHEMA,
} from '../../../shared/dtos/waiting-reason.dto';

@ApiExtraModels(...WAITING_REASON_DTO_LIST)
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

  @ApiProperty(WAITING_REASON_SCHEMA)
  reason!: WaitingReasonDto;
}
