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

  @ApiProperty({
    type: String,
    description: 'From its text; no other question of the pull request has it',
  })
  key!: string;

  @ApiProperty({ type: Boolean, description: 'Ticked in Docket' })
  isTicked!: boolean;

  @ApiProperty({
    type: 'integer',
    nullable: true,
    description: 'The issue that Docket created from it, also when it is not ticked any more',
  })
  issueNumber!: number | null;
}
