import { ApiProperty } from '@nestjs/swagger';

import type { StoryReviewState } from '@docket/config/src/item/story-review-state';
import { STORY_REVIEW_STATE } from '@docket/config/src/item/story-review-state';

import { ReviewItemDto } from './review-item.dto';

export class StoryReviewDto {
  @ApiProperty({ enum: Object.values(STORY_REVIEW_STATE) })
  state!: StoryReviewState;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'The comment on GitHub; null only with NO_REVIEW',
  })
  url!: string | null;

  @ApiProperty({
    type: [ReviewItemDto],
    description: 'In the order of the groups; empty unless LISTED',
  })
  itemList!: ReviewItemDto[];
}
