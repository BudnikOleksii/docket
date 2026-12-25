import { ApiProperty } from '@nestjs/swagger';

import { ITEM_ERROR_CODE } from '@docket/config/src/item/item-error-code';

import { CheckedRepositoryDto } from '../../../shared/dtos/checked-repository.dto';

export class ItemNotKnownDto {
  @ApiProperty({ type: String, enum: [ITEM_ERROR_CODE.ItemNotKnown] })
  code!: typeof ITEM_ERROR_CODE.ItemNotKnown;

  @ApiProperty({
    type: CheckedRepositoryDto,
    nullable: true,
    description: 'Null when Docket does not read the repository',
  })
  repository!: CheckedRepositoryDto | null;
}
