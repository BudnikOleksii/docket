import { ApiProperty } from '@nestjs/swagger';

import type { ReviewItemGroup } from '@docket/config/src/item/review-item-group';
import { REVIEW_ITEM_GROUP } from '@docket/config/src/item/review-item-group';
import type { ReviewItemStatus } from '@docket/config/src/item/review-item-status';
import { REVIEW_ITEM_STATUS } from '@docket/config/src/item/review-item-status';

import { ProofDto } from './proof.dto';

export class ReviewItemDto {
  @ApiProperty({ type: String, description: 'B1, A1 or C1, as in the review' })
  id!: string;

  @ApiProperty({ type: String, description: 'The text of the requirement in the review' })
  text!: string;

  @ApiProperty({ enum: Object.values(REVIEW_ITEM_STATUS) })
  status!: ReviewItemStatus;

  @ApiProperty({ type: String, nullable: true })
  note!: string | null;

  @ApiProperty({ enum: Object.values(REVIEW_ITEM_GROUP) })
  group!: ReviewItemGroup;

  @ApiProperty({
    type: Boolean,
    description: 'Every proof is a report that nobody verified; possible in every group',
  })
  isClaim!: boolean;

  @ApiProperty({ type: [ProofDto], description: 'The evidence, then the tests' })
  proofList!: ProofDto[];
}
