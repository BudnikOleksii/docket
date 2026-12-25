import { Controller, Get, Inject, Param } from '@nestjs/common';
import { ApiNotFoundResponse, ApiOkResponse, ApiParam, ApiTags } from '@nestjs/swagger';

import { ItemNotKnownDto } from './dtos/item-not-known.dto';
import { ItemResponseDto } from './dtos/item-response.dto';
import { ItemService } from './item.service';

@ApiTags('item')
@Controller('items')
export class ItemController {
  constructor(@Inject(ItemService) private readonly itemService: ItemService) {}

  @Get(':owner/:repo/:number')
  @ApiParam({ name: 'owner', type: String })
  @ApiParam({ name: 'repo', type: String })
  @ApiParam({ name: 'number', type: String })
  @ApiOkResponse({ type: ItemResponseDto })
  @ApiNotFoundResponse({
    type: ItemNotKnownDto,
    description: 'No open pull request in the data of a repository that Docket reads',
  })
  async find(
    @Param('owner') owner: string,
    @Param('repo') repo: string,
    @Param('number') number: string,
  ): Promise<ItemResponseDto> {
    return this.itemService.find({ owner, repo, number });
  }
}
