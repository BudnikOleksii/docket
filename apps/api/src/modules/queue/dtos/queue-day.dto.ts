import { ApiExtraModels, ApiProperty } from '@nestjs/swagger';

import { QueuePullRequestDto } from './queue-pull-request.dto';
import { QueueRowDto } from './queue-row.dto';
import { QuietPullRequestDto } from './quiet-pull-request.dto';

// The web app shows a row and a quiet one with the same component, which takes what they share.
@ApiExtraModels(QueuePullRequestDto)
export class QueueDayDto {
  @ApiProperty({ type: String, format: 'date' })
  date!: string;

  @ApiProperty({ type: 'integer' })
  mergedCount!: number;

  @ApiProperty({ type: [QueueRowDto] })
  rowList!: QueueRowDto[];

  @ApiProperty({ type: [QuietPullRequestDto] })
  quietList!: QuietPullRequestDto[];
}
