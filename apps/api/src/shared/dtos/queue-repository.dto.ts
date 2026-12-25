import { ApiProperty } from '@nestjs/swagger';

export class QueueRepositoryDto {
  @ApiProperty({ type: String })
  owner!: string;

  @ApiProperty({ type: String })
  name!: string;
}
