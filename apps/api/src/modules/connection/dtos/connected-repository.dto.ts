import { ApiProperty } from '@nestjs/swagger';

import type { ReadingState } from '@docket/config/src/connection/reading-state';
import { READING_STATE } from '@docket/config/src/connection/reading-state';
import type { WritingState } from '@docket/config/src/connection/writing-state';
import { WRITING_STATE } from '@docket/config/src/connection/writing-state';

import { QueueRepositoryDto } from '../../../shared/dtos/queue-repository.dto';

export class ConnectedRepositoryDto extends QueueRepositoryDto {
  @ApiProperty({
    enum: Object.values(READING_STATE),
    description: 'Whether the token can read the contents, the issues and the pull requests',
  })
  reading!: ReadingState;

  @ApiProperty({
    enum: Object.values(WRITING_STATE),
    description: 'Never that it works, because Docket sends no write to find out',
  })
  writing!: WritingState;
}
