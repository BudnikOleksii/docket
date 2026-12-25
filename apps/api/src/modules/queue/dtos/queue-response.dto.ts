import { ApiProperty } from '@nestjs/swagger';

import { CheckedRepositoryDto } from '../../../shared/dtos/checked-repository.dto';
import { QueueDayDto } from './queue-day.dto';
import { WaitingItemDto } from './waiting-item.dto';

export class QueueResponseDto {
  @ApiProperty({ type: [CheckedRepositoryDto] })
  repositoryList!: CheckedRepositoryDto[];

  @ApiProperty({ type: [WaitingItemDto], description: 'The oldest first' })
  waitingList!: WaitingItemDto[];

  @ApiProperty({ type: [QueueDayDto] })
  dayList!: QueueDayDto[];
}
