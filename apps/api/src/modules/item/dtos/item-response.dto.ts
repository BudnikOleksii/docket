import { ApiExtraModels, ApiProperty } from '@nestjs/swagger';

import { ITEM_STATE } from '@docket/config/src/item/item-state';

import type { WaitingReasonDto } from '../../../shared/dtos/waiting-reason.dto';

import {
  WAITING_REASON_DTO_LIST,
  WAITING_REASON_SCHEMA,
} from '../../../shared/dtos/waiting-reason.dto';
import { PullRequestItemDto } from './pull-request-item.dto';
import { RiskyFileDto } from './risky-file.dto';

@ApiExtraModels(...WAITING_REASON_DTO_LIST)
export class ItemResponseDto extends PullRequestItemDto {
  @ApiProperty({ type: String, enum: [ITEM_STATE.Open] })
  state!: typeof ITEM_STATE.Open;

  @ApiProperty({
    // With a discriminator the generated type would lose the null.
    oneOf: WAITING_REASON_SCHEMA.oneOf,
    nullable: true,
    description: 'The one of the queue; null when it does not wait',
  })
  reason!: WaitingReasonDto | null;

  @ApiProperty({ type: 'integer', description: 'Added and deleted lines of all files' })
  lineCount!: number;

  @ApiProperty({ type: [RiskyFileDto], description: 'The files that "approval needed" counts' })
  riskyFileList!: RiskyFileDto[];
}
