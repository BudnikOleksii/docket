import { ApiProperty } from '@nestjs/swagger';

import type { RepositoryFailureCode } from '@docket/config/src/repository/repository-failure-code';
import { REPOSITORY_FAILURE_CODE } from '@docket/config/src/repository/repository-failure-code';

import { ConnectedRepositoryDto } from './connected-repository.dto';

export class ConnectionResponseDto {
  @ApiProperty({ type: Boolean, description: 'Docket shows recorded data and uses no token' })
  isRecorded!: boolean;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Who the token belongs to; null with recorded data and with a failureCode',
  })
  login!: string | null;

  @ApiProperty({
    type: String,
    enum: [...Object.values(REPOSITORY_FAILURE_CODE), null],
    nullable: true,
    description: 'Why nothing is known about the token',
  })
  failureCode!: RepositoryFailureCode | null;

  @ApiProperty({
    type: [ConnectedRepositoryDto],
    description: 'In the order of the list; empty without a login',
  })
  repositoryList!: ConnectedRepositoryDto[];
}
