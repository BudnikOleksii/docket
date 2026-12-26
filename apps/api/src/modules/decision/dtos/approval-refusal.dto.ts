import { ApiProperty } from '@nestjs/swagger';

import type { ApprovalRefusalCode } from '@docket/config/src/decision/approval-refusal-code';
import { APPROVAL_REFUSAL_CODE } from '@docket/config/src/decision/approval-refusal-code';
import type { LabelState } from '@docket/config/src/decision/label-state';
import { LABEL_STATE } from '@docket/config/src/decision/label-state';
import type { RepositoryFailureCode } from '@docket/config/src/repository/repository-failure-code';
import { REPOSITORY_FAILURE_CODE } from '@docket/config/src/repository/repository-failure-code';

export class ApprovalRefusalDto {
  @ApiProperty({ enum: Object.values(APPROVAL_REFUSAL_CODE) })
  code!: ApprovalRefusalCode;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'The head that GitHub named last; null when it named none',
  })
  headSha!: string | null;

  @ApiProperty({
    enum: Object.values(LABEL_STATE),
    description: 'Is `approved` on the pull request now, whether it counts or not',
  })
  labelState!: LabelState;

  @ApiProperty({
    type: String,
    enum: [...Object.values(REPOSITORY_FAILURE_CODE), null],
    nullable: true,
    description:
      'Why GitHub did not do a step. With another code than GITHUB_FAILED the removal of the label failed',
  })
  gitHubFailureCode!: RepositoryFailureCode | null;
}
