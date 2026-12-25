import { ApiProperty } from '@nestjs/swagger';

export class DeviationDto {
  @ApiProperty({ type: String, description: 'The one of the requirement when it was written' })
  id!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    description:
      'The requirement it was written for, raw Markdown; null when this text is not known, because it was reworded or not stored',
  })
  text!: string | null;

  @ApiProperty({
    type: String,
    description: 'What the agent gave as the reason, raw Markdown without the marker line',
  })
  reason!: string;
}
