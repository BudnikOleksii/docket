import { ApiProperty } from '@nestjs/swagger';

import { CheckedRepositoryDto } from './checked-repository.dto';
import { QueueDayDto } from './queue-day.dto';

export class QueueResponseDto {
  @ApiProperty({ type: [CheckedRepositoryDto] })
  repositoryList!: CheckedRepositoryDto[];

  @ApiProperty({ type: [QueueDayDto] })
  dayList!: QueueDayDto[];
}
