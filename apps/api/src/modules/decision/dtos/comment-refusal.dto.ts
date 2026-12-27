import { ApiProperty } from '@nestjs/swagger';

import type { CommentRefusalCode } from '@docket/config/src/decision/comment-refusal-code';
import { COMMENT_REFUSAL_CODE } from '@docket/config/src/decision/comment-refusal-code';
import type { CommentState } from '@docket/config/src/decision/comment-state';
import { COMMENT_STATE } from '@docket/config/src/decision/comment-state';
import type { LabelState } from '@docket/config/src/decision/label-state';
import { LABEL_STATE } from '@docket/config/src/decision/label-state';
import type { RepositoryFailureCode } from '@docket/config/src/repository/repository-failure-code';
import { REPOSITORY_FAILURE_CODE } from '@docket/config/src/repository/repository-failure-code';

export class CommentRefusalDto {
  @ApiProperty({ enum: Object.values(COMMENT_REFUSAL_CODE) })
  code!: CommentRefusalCode;

  @ApiProperty({
    enum: Object.values(COMMENT_STATE),
    description: 'What this request did with the comment; NOT_POSTED for one without a text',
  })
  commentState!: CommentState;

  @ApiProperty({
    enum: Object.values(LABEL_STATE),
    description: 'Is `needs human` on the item now',
  })
  labelState!: LabelState;

  @ApiProperty({
    type: String,
    enum: [...Object.values(REPOSITORY_FAILURE_CODE), null],
    nullable: true,
    description: 'Why GitHub did not do a step, with the code GITHUB_FAILED',
  })
  gitHubFailureCode!: RepositoryFailureCode | null;
}
