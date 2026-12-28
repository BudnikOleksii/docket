import { ApiProperty } from '@nestjs/swagger';

import type { RepositoryFailureCode } from '@docket/config/src/repository/repository-failure-code';
import { REPOSITORY_FAILURE_CODE } from '@docket/config/src/repository/repository-failure-code';
import type { RepositoryRefusalCode } from '@docket/config/src/repository/repository-refusal-code';
import { REPOSITORY_REFUSAL_CODE } from '@docket/config/src/repository/repository-refusal-code';

import { QueueRepositoryDto } from '../../../shared/dtos/queue-repository.dto';

export class RepositoryRefusalDto {
  @ApiProperty({ enum: Object.values(REPOSITORY_REFUSAL_CODE) })
  code!: RepositoryRefusalCode;

  @ApiProperty({
    type: QueueRepositoryDto,
    nullable: true,
    description: 'With the code ALREADY_LISTED the entry that is there, maybe under another name',
  })
  repository!: QueueRepositoryDto | null;

  @ApiProperty({
    type: String,
    enum: [...Object.values(REPOSITORY_FAILURE_CODE), null],
    nullable: true,
    description: 'Why the repository could not be read, with the code GITHUB_FAILED',
  })
  gitHubFailureCode!: RepositoryFailureCode | null;
}
