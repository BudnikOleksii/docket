import { ApiProperty } from '@nestjs/swagger';

import { QueuePullRequestDto } from './queue-pull-request.dto';

export class QuietPullRequestDto extends QueuePullRequestDto {
  @ApiProperty({
    type: Boolean,
    description: 'It has a reason and the owner has looked at it; false when it never was a row',
  })
  isSeen!: boolean;
}
