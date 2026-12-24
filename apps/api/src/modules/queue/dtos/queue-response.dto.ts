import { ApiProperty } from '@nestjs/swagger';

import { QueueDayDto } from './queue-day.dto';

export class QueueResponseDto {
  @ApiProperty({ type: [QueueDayDto] })
  dayList!: QueueDayDto[];
}
