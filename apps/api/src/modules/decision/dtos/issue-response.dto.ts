import { ApiProperty } from '@nestjs/swagger';

export class IssueResponseDto {
  @ApiProperty({ type: 'integer', description: 'The number that GitHub gave to the issue' })
  issueNumber!: number;
}
