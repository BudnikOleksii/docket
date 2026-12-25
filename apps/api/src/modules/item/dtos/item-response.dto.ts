import { ApiExtraModels, ApiProperty } from '@nestjs/swagger';

import { ITEM_STATE } from '@docket/config/src/item/item-state';

import type { WaitingReasonDto } from '../../../shared/dtos/waiting-reason.dto';

import {
  OPTIONAL_WAITING_REASON_SCHEMA,
  WAITING_REASON_DTO_LIST,
} from '../../../shared/dtos/waiting-reason.dto';
import { AgentCommentDto } from './agent-comment.dto';
import { PullRequestItemDto } from './pull-request-item.dto';
import { RiskyFileDto } from './risky-file.dto';

@ApiExtraModels(...WAITING_REASON_DTO_LIST)
export class ItemResponseDto extends PullRequestItemDto {
  @ApiProperty({ type: String, enum: [ITEM_STATE.Open] })
  state!: typeof ITEM_STATE.Open;

  @ApiProperty(OPTIONAL_WAITING_REASON_SCHEMA)
  reason!: WaitingReasonDto | null;

  @ApiProperty({ type: 'integer', description: 'Added and deleted lines of all files' })
  lineCount!: number;

  @ApiProperty({ type: [RiskyFileDto], description: 'The files that "approval needed" counts' })
  riskyFileList!: RiskyFileDto[];

  @ApiProperty({
    type: AgentCommentDto,
    nullable: true,
    description:
      'With "agent stopped" the last report on it or on its story, with "question to answer" the last comment before the label; null when there is none, and with every other reason',
  })
  agentComment!: AgentCommentDto | null;
}
