import { ApiProperty } from '@nestjs/swagger';

export class IssuePullRequestDto {
  @ApiProperty({ type: 'integer' })
  number!: number;

  @ApiProperty({ type: String })
  title!: string;
}
