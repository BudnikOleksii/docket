import {
  Body,
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Post,
  Put,
} from '@nestjs/common';
import {
  ApiBadGatewayResponse,
  ApiBadRequestResponse,
  ApiBody,
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiHeader,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';

import { WHOLE_ROW_KEY } from '@docket/config/src/decision/whole-row-key';

import { ApproveRequestPipe } from './approve-request.pipe';
import { CommentRequestPipe } from './comment-request.pipe';
import { CommentService } from './comment.service';
import { DecisionService } from './decision.service';
import { ApprovalRefusalDto } from './dtos/approval-refusal.dto';
import { ApprovalResponseDto } from './dtos/approval-response.dto';
import { ApproveRequestDto } from './dtos/approve-request.dto';
import { CommentRefusalDto } from './dtos/comment-refusal.dto';
import { CommentRequestDto } from './dtos/comment-request.dto';
import { CommentResponseDto } from './dtos/comment-response.dto';
import { SeenRefusalDto } from './dtos/seen-refusal.dto';
import { MarkService } from './mark.service';

interface ItemAddress {
  owner: string;
  repo: string;
  number: string;
}

interface MarkAddress extends ItemAddress {
  itemKey: string;
}

/** The generated client sends the media type of a writing request only together with a body. */
const EMPTY_BODY = {
  description: 'An empty object; the API ignores what is in it',
  schema: { type: 'object', additionalProperties: false },
};

const ITEM_KEY_PARAM = {
  name: 'itemKey',
  type: String,
  description: `The key of a question, or \`${WHOLE_ROW_KEY}\` for the whole row`,
};

const REQUEST_HEADER = {
  name: 'X-Docket-Request',
  required: true,
  enum: ['1'],
  description: 'A page of another origin cannot send it',
};

@ApiTags('decision')
@Controller('items')
export class DecisionController {
  constructor(
    @Inject(DecisionService) private readonly decisionService: DecisionService,
    @Inject(CommentService) private readonly commentService: CommentService,
    @Inject(MarkService) private readonly markService: MarkService,
  ) {}

  /** 200, because nothing with an address of its own is created. */
  @Post(':owner/:repo/:number/approvals')
  @HttpCode(HttpStatus.OK)
  @ApiParam({ name: 'owner', type: String })
  @ApiParam({ name: 'repo', type: String })
  @ApiParam({ name: 'number', type: String })
  @ApiBody({ type: ApproveRequestDto })
  @ApiHeader(REQUEST_HEADER)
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

  /** 200 like an approval: Docket gives the comment no address of its own. */
  @Post(':owner/:repo/:number/comments')
  @HttpCode(HttpStatus.OK)
  @ApiParam({ name: 'owner', type: String })
  @ApiParam({ name: 'repo', type: String })
  @ApiParam({ name: 'number', type: String })
  @ApiBody({ type: CommentRequestDto })
  @ApiHeader(REQUEST_HEADER)
  @ApiOkResponse({
    type: CommentResponseDto,
    description: 'GitHub confirmed everything that was asked for',
  })
  @ApiBadRequestResponse({ description: 'The body does not fit, or its text cannot be posted' })
  @ApiForbiddenResponse({
    description: 'Not JSON, without the header, or not from the web app of Docket',
  })
  @ApiNotFoundResponse({
    type: CommentRefusalDto,
    description: 'No issue or pull request of a repository that Docket reads',
  })
  @ApiConflictResponse({ type: CommentRefusalDto, description: 'Refused, and the code says why' })
  @ApiBadGatewayResponse({ type: CommentRefusalDto, description: 'GitHub did not do a step' })
  async comment(
    @Param() { owner, repo, number }: ItemAddress,
    @Body(CommentRequestPipe) { body, resume }: CommentRequestDto,
  ): Promise<CommentResponseDto> {
    return this.commentService.comment({ owner, repo, number, body, isResuming: resume });
  }

  /** Ticks one question, or marks a row without questions. */
  @Put(':owner/:repo/:number/seen/:itemKey')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiParam({ name: 'owner', type: String })
  @ApiParam({ name: 'repo', type: String })
  @ApiParam({ name: 'number', type: String })
  @ApiParam(ITEM_KEY_PARAM)
  @ApiBody(EMPTY_BODY)
  @ApiHeader(REQUEST_HEADER)
  @ApiNoContentResponse({ description: 'It is marked, also when it was before' })
  @ApiForbiddenResponse({
    description: 'Not JSON, without the header, or not from the web app of Docket',
  })
  @ApiNotFoundResponse({
    type: SeenRefusalDto,
    description: 'Docket keeps no such pull request, or it has no such key',
  })
  @ApiConflictResponse({
    type: SeenRefusalDto,
    description: 'It is not a row, or a whole row with questions',
  })
  async markSeen(@Param() { owner, repo, number, itemKey }: MarkAddress): Promise<void> {
    await this.markService.mark({ owner, repo, number, itemKey });
  }

  /** Takes one tick back, or brings the whole row back with none of its marks. */
  @Delete(':owner/:repo/:number/seen/:itemKey')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiParam({ name: 'owner', type: String })
  @ApiParam({ name: 'repo', type: String })
  @ApiParam({ name: 'number', type: String })
  @ApiParam(ITEM_KEY_PARAM)
  @ApiBody(EMPTY_BODY)
  @ApiHeader(REQUEST_HEADER)
  @ApiNoContentResponse({ description: 'It is not marked, also when it was not before' })
  @ApiForbiddenResponse({
    description: 'Not JSON, without the header, or not from the web app of Docket',
  })
  @ApiNotFoundResponse({
    type: SeenRefusalDto,
    description: 'Docket keeps no such pull request, or it has no such key',
  })
  @ApiConflictResponse({ type: SeenRefusalDto, description: 'It is not a row' })
  async unmarkSeen(@Param() { owner, repo, number, itemKey }: MarkAddress): Promise<void> {
    await this.markService.unmark({ owner, repo, number, itemKey });
  }
}
