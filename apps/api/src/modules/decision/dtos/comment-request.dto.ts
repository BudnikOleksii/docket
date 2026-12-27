import { ApiProperty } from '@nestjs/swagger';

import { MAX_COMMENT_LENGTH } from '@docket/config/src/decision/comment-text';

export class CommentRequestDto {
  @ApiProperty({
    type: String,
    nullable: true,
    maxLength: MAX_COMMENT_LENGTH,
    description:
      'Posted character by character. Null posts nothing and only removes the label, for a comment of an earlier request',
  })
  body!: string | null;

  @ApiProperty({
    type: Boolean,
    description: 'Remove `needs human` from the issue after the comment',
  })
  resume!: boolean;
}
