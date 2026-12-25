import { ApiProperty } from '@nestjs/swagger';

import type { RiskyFileGroup } from '@docket/config/src/item/risky-file-group';
import { RISKY_FILE_GROUP } from '@docket/config/src/item/risky-file-group';

export class RiskyFileDto {
  @ApiProperty({ type: String })
  path!: string;

  @ApiProperty({ type: String, nullable: true, description: 'The old path of a renamed file' })
  previousPath!: string | null;

  @ApiProperty({ enum: Object.values(RISKY_FILE_GROUP) })
  group!: RiskyFileGroup;

  @ApiProperty({ type: 'integer' })
  addedCount!: number;

  @ApiProperty({ type: 'integer' })
  deletedCount!: number;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'The unified diff from the first hunk on; null when GitHub sends none',
  })
  patch!: string | null;

  @ApiProperty({
    type: String,
    description: 'The file at the head commit on GitHub; for a deleted file the diff there',
  })
  url!: string;
}
