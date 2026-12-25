import { ApiProperty } from '@nestjs/swagger';

export class ChangedSpecDto {
  @ApiProperty({ type: String, description: 'For a moved spec the old name' })
  capability!: string;

  @ApiProperty({ type: String, description: 'The diff of its file on GitHub' })
  url!: string;
}
