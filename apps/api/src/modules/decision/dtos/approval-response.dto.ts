import { ApiProperty } from '@nestjs/swagger';

export class ApprovalResponseDto {
  @ApiProperty({ type: String, description: 'The commit that GitHub confirmed as approved' })
  headSha!: string;
}
