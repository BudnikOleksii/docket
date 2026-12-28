import { ApiProperty } from '@nestjs/swagger';

import { CheckedRepositoryDto } from '../../../shared/dtos/checked-repository.dto';

export class RepositoryListResponseDto {
  @ApiProperty({
    type: Boolean,
    description: 'Docket shows recorded data, and the list cannot be changed',
  })
  isRecorded!: boolean;

  @ApiProperty({
    type: [CheckedRepositoryDto],
    description: 'In the order in which they were added',
  })
  repositoryList!: CheckedRepositoryDto[];
}
