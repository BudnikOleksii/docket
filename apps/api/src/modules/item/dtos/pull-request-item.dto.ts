import { ApiProperty } from '@nestjs/swagger';

import { CheckedRepositoryDto } from '../../../shared/dtos/checked-repository.dto';
import { HeadReviewDto } from './head-review.dto';
import { StoryReviewDto } from './story-review.dto';

/** What the answers for an open and for a merged pull request share. */
export class PullRequestItemDto {
  @ApiProperty({ type: CheckedRepositoryDto })
  repository!: CheckedRepositoryDto;

  @ApiProperty({ type: 'integer' })
  number!: number;

  @ApiProperty({ type: String })
  title!: string;

  @ApiProperty({ type: String, description: 'The address on GitHub' })
  url!: string;

  @ApiProperty({
    type: String,
    description: 'The commit that everything here belongs to: the last one of the branch',
  })
  headSha!: string;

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
}
