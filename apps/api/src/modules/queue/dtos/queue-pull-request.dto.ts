import { ApiProperty } from '@nestjs/swagger';

export class QueueRepositoryDto {
  @ApiProperty({ type: String })
  owner!: string;

  @ApiProperty({ type: String })
  name!: string;
}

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
