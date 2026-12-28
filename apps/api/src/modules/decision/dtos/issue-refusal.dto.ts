import { ApiProperty } from '@nestjs/swagger';

import type { IssueRefusalCode } from '@docket/config/src/decision/issue-refusal-code';
import { ISSUE_REFUSAL_CODE } from '@docket/config/src/decision/issue-refusal-code';
import type { IssueState } from '@docket/config/src/decision/issue-state';
import { ISSUE_STATE } from '@docket/config/src/decision/issue-state';
import type { RepositoryFailureCode } from '@docket/config/src/repository/repository-failure-code';
import { REPOSITORY_FAILURE_CODE } from '@docket/config/src/repository/repository-failure-code';

export class IssueRefusalDto {
  @ApiProperty({ enum: Object.values(ISSUE_REFUSAL_CODE) })
  code!: IssueRefusalCode;

  @ApiProperty({
    enum: Object.values(ISSUE_STATE),
    description: 'What this request, or the one that it waited for, did with the issue',
  })
  issueState!: IssueState;

  @ApiProperty({
    type: 'integer',
    nullable: true,
    description:
      'With the code ISSUE_EXISTS the issue that is there already, with NOT_STORED the new one',
  })
  issueNumber!: number | null;

  @ApiProperty({
    type: String,
    enum: [...Object.values(REPOSITORY_FAILURE_CODE), null],
    nullable: true,
    description: 'Why GitHub did not confirm the issue, with the code GITHUB_FAILED',
  })
  gitHubFailureCode!: RepositoryFailureCode | null;
}
