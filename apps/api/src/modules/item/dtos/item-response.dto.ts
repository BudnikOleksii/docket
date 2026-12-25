import { ApiExtraModels, ApiProperty } from '@nestjs/swagger';

import type { WaitingReasonDto } from '../../../shared/dtos/waiting-reason.dto';

import { CheckedRepositoryDto } from '../../../shared/dtos/checked-repository.dto';
import {
  WAITING_REASON_DTO_LIST,
  WAITING_REASON_SCHEMA,
} from '../../../shared/dtos/waiting-reason.dto';
import { HeadReviewDto } from './head-review.dto';
import { RiskyFileDto } from './risky-file.dto';
import { StoryReviewDto } from './story-review.dto';

@ApiExtraModels(...WAITING_REASON_DTO_LIST)
export class ItemResponseDto {
  @ApiProperty({ type: CheckedRepositoryDto })
  repository!: CheckedRepositoryDto;

  @ApiProperty({ type: 'integer' })
  number!: number;

  @ApiProperty({ type: String })
  title!: string;

  @ApiProperty({ type: String, description: 'The address on GitHub' })
  url!: string;

  @ApiProperty({ type: String, description: 'The commit that everything here belongs to' })
  headSha!: string;

  @ApiProperty({
    // With a discriminator the generated type would lose the null.
    oneOf: WAITING_REASON_SCHEMA.oneOf,
    nullable: true,
    description: 'The one of the queue; null when it does not wait',
  })
  reason!: WaitingReasonDto | null;

  @ApiProperty({
    type: HeadReviewDto,
    nullable: true,
    description: 'The latest review of the head commit; null when it has none',
  })
  headReview!: HeadReviewDto | null;

  @ApiProperty({
    type: StoryReviewDto,
    description: 'What that review says about each requirement of the story',
  })
  storyReview!: StoryReviewDto;

  @ApiProperty({ type: 'integer', description: 'All changed files' })
  fileCount!: number;

  @ApiProperty({ type: 'integer', description: 'Added and deleted lines of all files' })
  lineCount!: number;

  @ApiProperty({ type: [RiskyFileDto], description: 'The files that "approval needed" counts' })
  riskyFileList!: RiskyFileDto[];
}
