import { ApiProperty } from '@nestjs/swagger';

import { QueueRepositoryDto } from './queue-pull-request.dto';

export class CheckedRepositoryDto extends QueueRepositoryDto {
  @ApiProperty({
    type: String,
    format: 'date-time',
    description: 'When its data was read from GitHub',
  })
  readAt!: string;
}
