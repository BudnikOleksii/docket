import { ApiExtraModels, ApiProperty } from '@nestjs/swagger';

import { ITEM_STATE } from '@docket/config/src/item/item-state';

import type { ReasonDto } from '../../../shared/dtos/reason.dto';

import { REASON_DTO_LIST, REASON_LIST_SCHEMA } from '../../../shared/dtos/reason.dto';
import { ChangedSpecDto } from './changed-spec.dto';
import { PullRequestItemDto } from './pull-request-item.dto';
import { QuestionDto } from './question.dto';

@ApiExtraModels(...REASON_DTO_LIST)
export class MergedItemResponseDto extends PullRequestItemDto {
  @ApiProperty({ type: String, enum: [ITEM_STATE.Merged] })
  state!: typeof ITEM_STATE.Merged;

  @ApiProperty({ type: String, format: 'date-time' })
  mergedAt!: string;

  @ApiProperty({
    type: 'integer',
    nullable: true,
    description: 'Added and deleted lines of all files; null when one of them has no count',
  })
  lineCount!: number | null;

  @ApiProperty({
    ...REASON_LIST_SCHEMA,
    description: 'The ones of the queue; empty for a quiet pull request',
  })
  reasonList!: ReasonDto[];

  @ApiProperty({
    type: [QuestionDto],
    description: 'The ones that "question not answered" counts, in the order of the body',
  })
  questionList!: QuestionDto[];

  @ApiProperty({
    type: [ChangedSpecDto],
    description: 'The ones that "a user can notice it" names, in the same order',
  })
  changedSpecList!: ChangedSpecDto[];
}
