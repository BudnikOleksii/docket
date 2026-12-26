import { Body, Controller, HttpCode, HttpStatus, Inject, Param, Post } from '@nestjs/common';
import {
  ApiBadGatewayResponse,
  ApiBadRequestResponse,
  ApiBody,
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiHeader,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';

import { ApproveRequestPipe } from './approve-request.pipe';
import { DecisionService } from './decision.service';
import { ApprovalRefusalDto } from './dtos/approval-refusal.dto';
import { ApprovalResponseDto } from './dtos/approval-response.dto';
import { ApproveRequestDto } from './dtos/approve-request.dto';

interface ItemAddress {
  owner: string;
  repo: string;
  number: string;
}

@ApiTags('decision')
@Controller('items')
export class DecisionController {
  constructor(@Inject(DecisionService) private readonly decisionService: DecisionService) {}

  /** 200, because nothing with an address of its own is created. */
  @Post(':owner/:repo/:number/approvals')
  @HttpCode(HttpStatus.OK)
  @ApiParam({ name: 'owner', type: String })
  @ApiParam({ name: 'repo', type: String })
  @ApiParam({ name: 'number', type: String })
  @ApiBody({ type: ApproveRequestDto })
  @ApiHeader({
    name: 'X-Docket-Request',
    required: true,
    enum: ['1'],
    description: 'A page of another origin cannot send it',
  })
  @ApiOkResponse({
    type: ApprovalResponseDto,
    description: 'GitHub confirmed the approval of this commit',
  })
  @ApiBadRequestResponse({ description: 'The body has no full SHA' })
  @ApiForbiddenResponse({
    description: 'Not JSON, without the header, or not from the web app of Docket',
  })
  @ApiNotFoundResponse({
    type: ApprovalRefusalDto,
    description: 'No pull request of a repository that Docket reads',
  })
  @ApiConflictResponse({
    type: ApprovalRefusalDto,
    description: 'The pull request is not approved, and the code says why',
  })
  @ApiBadGatewayResponse({ type: ApprovalRefusalDto, description: 'GitHub did not do a step' })
  async approve(
    @Param() { owner, repo, number }: ItemAddress,
    @Body(ApproveRequestPipe) { headSha }: ApproveRequestDto,
  ): Promise<ApprovalResponseDto> {
    return this.decisionService.approve({ owner, repo, number, headSha });
  }
}
