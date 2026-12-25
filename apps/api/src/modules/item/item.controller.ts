import { Controller, Get, Inject, Param } from '@nestjs/common';
import {
  ApiExtraModels,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';

import type { ItemAnswerDto } from './dtos/item-answer.dto';

import { ITEM_ANSWER_DTO_LIST, ITEM_ANSWER_SCHEMA } from './dtos/item-answer.dto';
import { ItemNotKnownDto } from './dtos/item-not-known.dto';
import { ItemService } from './item.service';

@ApiTags('item')
@Controller('items')
export class ItemController {
  constructor(@Inject(ItemService) private readonly itemService: ItemService) {}

  @Get(':owner/:repo/:number')
  @ApiParam({ name: 'owner', type: String })
  @ApiParam({ name: 'repo', type: String })
  @ApiParam({ name: 'number', type: String })
  @ApiExtraModels(...ITEM_ANSWER_DTO_LIST)
  @ApiOkResponse({ schema: ITEM_ANSWER_SCHEMA })
  @ApiNotFoundResponse({
    type: ItemNotKnownDto,
    description:
      'Neither an open issue nor an open or a merged pull request in the data of a repository that Docket reads',
  })
  async find(
    @Param('owner') owner: string,
    @Param('repo') repo: string,
    @Param('number') number: string,
  ): Promise<ItemAnswerDto> {
    return this.itemService.find({ owner, repo, number });
  }
}
