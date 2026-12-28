import { Body, Controller, HttpCode, HttpStatus, Inject, Param, Post } from '@nestjs/common';
import {
  ApiBadGatewayResponse,
  ApiBadRequestResponse,
  ApiBody,
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiHeader,
  ApiInternalServerErrorResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';

import type { ItemAddress } from './item-address';

import { REQUEST_HEADER } from '../../shared/request-header';
import { IssueRefusalDto } from './dtos/issue-refusal.dto';
import { IssueRequestDto } from './dtos/issue-request.dto';
import { IssueResponseDto } from './dtos/issue-response.dto';
import { IssueRequestPipe } from './issue-request.pipe';
import { IssueService } from './issue.service';

@ApiTags('decision')
@Controller('items')
export class IssueController {
  constructor(@Inject(IssueService) private readonly issueService: IssueService) {}

  /** 200 like a comment: Docket gives the issue no address of its own. */
  @Post(':owner/:repo/:number/issues')
  @HttpCode(HttpStatus.OK)
  @ApiParam({ name: 'owner', type: String })
  @ApiParam({ name: 'repo', type: String })
  @ApiParam({ name: 'number', type: String })
  @ApiBody({ type: IssueRequestDto })
  @ApiHeader(REQUEST_HEADER)
  @ApiOkResponse({
    type: IssueResponseDto,
    description: 'GitHub confirmed the issue, and the question or the row is marked',
  })
  @ApiBadRequestResponse({
    description: 'The body does not fit, or GitHub could not take its title or its text',
  })
  @ApiForbiddenResponse({
    description: 'Not JSON, without the header, or not from the web app of Docket',
  })
  @ApiNotFoundResponse({
    type: IssueRefusalDto,
    description: 'Docket keeps no such pull request, or it has no such key',
  })
  @ApiConflictResponse({ type: IssueRefusalDto, description: 'Refused, and the code says why' })
  @ApiBadGatewayResponse({ type: IssueRefusalDto, description: 'GitHub did not confirm the issue' })
  @ApiInternalServerErrorResponse({
    type: IssueRefusalDto,
    description: 'The issue exists, and its number could not be stored',
  })
  async create(
    @Param() { owner, repo, number }: ItemAddress,
    @Body(IssueRequestPipe) { itemKey, title, body }: IssueRequestDto,
  ): Promise<IssueResponseDto> {
    return this.issueService.create({ owner, repo, number, itemKey, title, body });
  }
}
