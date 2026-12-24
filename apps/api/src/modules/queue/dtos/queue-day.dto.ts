import { ApiProperty } from '@nestjs/swagger';

import { QueuePullRequestDto } from './queue-pull-request.dto';
import { QueueRowDto } from './queue-row.dto';

export class QueueDayDto {
  @ApiProperty({ type: String, format: 'date' })
  date!: string;

  @ApiProperty({ type: 'integer' })
  mergedCount!: number;

  @ApiProperty({ type: [QueueRowDto] })
  rowList!: QueueRowDto[];

  @ApiProperty({ type: [QueuePullRequestDto] })
  quietList!: QueuePullRequestDto[];
}
