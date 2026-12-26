import { ApiExtraModels, ApiProperty } from '@nestjs/swagger';

import { ITEM_STATE } from '@docket/config/src/item/item-state';

import type { WaitingReasonDto } from '../../../shared/dtos/waiting-reason.dto';

import { CheckedRepositoryDto } from '../../../shared/dtos/checked-repository.dto';
import {
  OPTIONAL_WAITING_REASON_SCHEMA,
  WAITING_REASON_DTO_LIST,
} from '../../../shared/dtos/waiting-reason.dto';
import { AgentCommentDto } from './agent-comment.dto';
import { DeviationDto } from './deviation.dto';
import { IssuePullRequestDto } from './issue-pull-request.dto';

@ApiExtraModels(...WAITING_REASON_DTO_LIST)
export class OpenIssueResponseDto {
  @ApiProperty({ type: String, enum: [ITEM_STATE.OpenIssue] })
  state!: typeof ITEM_STATE.OpenIssue;

  @ApiProperty({ type: CheckedRepositoryDto })
  repository!: CheckedRepositoryDto;

  @ApiProperty({ type: 'integer' })
  number!: number;

  @ApiProperty({ type: String })
  title!: string;

  @ApiProperty({ type: String, description: 'The address on GitHub' })
  url!: string;

  @ApiProperty(OPTIONAL_WAITING_REASON_SCHEMA)
  reason!: WaitingReasonDto | null;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    description: 'Null when it does not wait',
  })
  waitingSince!: string | null;

  @ApiProperty({
    type: IssuePullRequestDto,
    nullable: true,
    description: 'The open one, the newest when there are several; null without one',
  })
  pullRequest!: IssuePullRequestDto | null;

  @ApiProperty({
    type: [DeviationDto],
    description:
      'The open ones that Docket found; with "agent stopped" the ones that the reason names, in its order. The comments of an issue with neither a waiting label nor an open pull request are not read, so its list is empty even when it has a deviation',
  })
  deviationList!: DeviationDto[];

  @ApiProperty({
    type: AgentCommentDto,
    nullable: true,
    description:
      'With "agent stopped" the last report, with "question to answer" the last comment before the label; null when there is none, and without a reason',
  })
  agentComment!: AgentCommentDto | null;
}
