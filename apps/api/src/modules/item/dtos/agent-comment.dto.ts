import { ApiProperty } from '@nestjs/swagger';

export class AgentCommentDto {
  @ApiProperty({ type: String, description: 'Raw Markdown without the marker line' })
  text!: string;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: string;

  @ApiProperty({ type: String, description: 'The comment on GitHub' })
  url!: string;
}
