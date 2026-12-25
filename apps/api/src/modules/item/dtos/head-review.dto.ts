import { ApiProperty } from '@nestjs/swagger';

import type { HeadReviewState } from '@docket/config/src/item/head-review-state';
import { HEAD_REVIEW_STATE } from '@docket/config/src/item/head-review-state';

export class HeadReviewDto {
  @ApiProperty({ enum: Object.values(HEAD_REVIEW_STATE) })
  state!: HeadReviewState;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: string;
}
