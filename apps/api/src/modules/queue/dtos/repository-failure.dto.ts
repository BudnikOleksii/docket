import { ApiProperty } from '@nestjs/swagger';

import type { RepositoryFailureCode } from '@docket/config/src/repository/repository-failure-code';
import { REPOSITORY_FAILURE_CODE } from '@docket/config/src/repository/repository-failure-code';

export class RepositoryFailureDto {
  @ApiProperty({ enum: Object.values(REPOSITORY_FAILURE_CODE) })
  code!: RepositoryFailureCode;

  @ApiProperty({
    type: String,
    format: 'date-time',
    description: 'The first failure with this code after the last success',
  })
  since!: string;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    description: 'With LIMIT_REACHED: GitHub is not asked before this time',
  })
  limitEndsAt!: string | null;
}
