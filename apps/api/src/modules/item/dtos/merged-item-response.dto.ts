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
    type: String,
    nullable: true,
    description:
      'The full SHA of the commit that the merge made on the base branch; null when it is not known',
  })
  mergeCommitSha!: string | null;

  @ApiProperty({
    type: 'integer',
    nullable: true,
    description: 'Added and deleted lines of all files; null when one of them has no count',
  })
  lineCount!: number | null;

  @ApiProperty({
    ...REASON_LIST_SCHEMA,
    description: 'The ones of the queue, also when it is seen; empty when it never was a row',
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

  @ApiProperty({
    type: Boolean,
    description: 'It has a reason and the owner has looked at it, by the rule of the queue',
  })
  isSeen!: boolean;

  @ApiProperty({
    type: 'integer',
    nullable: true,
    description:
      'The issue that Docket created from the whole row, also when it was brought back or has questions now',
  })
  issueNumber!: number | null;
}
