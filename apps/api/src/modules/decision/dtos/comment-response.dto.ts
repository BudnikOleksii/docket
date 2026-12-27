import { ApiProperty } from '@nestjs/swagger';

export class CommentResponseDto {
  @ApiProperty({
    type: Boolean,
    description: 'The removal of `needs human` was asked for, and the label is gone',
  })
  isResumed!: boolean;
}
