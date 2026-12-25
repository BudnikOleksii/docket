import { ApiProperty } from '@nestjs/swagger';

export class QuestionDto {
  @ApiProperty({ type: String, description: 'Raw Markdown of the pull request' })
  text!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'The nearest heading above it, raw Markdown without the # marks',
  })
  heading!: string | null;
}
