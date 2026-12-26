import { ApiProperty } from '@nestjs/swagger';

export class ApproveRequestDto {
  @ApiProperty({
    type: String,
    pattern: '^[0-9a-f]{40}$',
    description: 'The head commit that the owner has read',
  })
  headSha!: string;
}
