import { ApiProperty } from '@nestjs/swagger';

import { QueueRepositoryDto } from '../../../shared/dtos/queue-repository.dto';

export class QueuePullRequestDto {
  @ApiProperty({ type: QueueRepositoryDto })
  repository!: QueueRepositoryDto;

  @ApiProperty({ type: 'integer' })
  number!: number;

  @ApiProperty({ type: String })
  title!: string;

  @ApiProperty({ type: String, description: 'The address on GitHub' })
  url!: string;

  @ApiProperty({ type: String, format: 'date-time' })
  mergedAt!: string;
}
