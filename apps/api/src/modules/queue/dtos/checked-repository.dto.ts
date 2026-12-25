import { ApiProperty } from '@nestjs/swagger';

import { QueueRepositoryDto } from './queue-pull-request.dto';
import { RepositoryFailureDto } from './repository-failure.dto';

export class CheckedRepositoryDto extends QueueRepositoryDto {
  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    description: 'When its last complete reading began; null when it was never read completely',
  })
  readAt!: string | null;

  @ApiProperty({
    type: RepositoryFailureDto,
    nullable: true,
    description: 'What is wrong with it now, if anything is',
  })
  failure!: RepositoryFailureDto | null;
}
