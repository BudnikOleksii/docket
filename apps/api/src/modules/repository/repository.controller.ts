import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Post,
} from '@nestjs/common';
import {
  ApiBadGatewayResponse,
  ApiBadRequestResponse,
  ApiBody,
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiHeader,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';

import type { RepositoryName } from '@docket/config/src/repository/repository-name';

import { CheckedRepositoryDto } from '../../shared/dtos/checked-repository.dto';
import { EMPTY_BODY } from '../../shared/empty-body';
import { REQUEST_HEADER } from '../../shared/request-header';
import { RepositoryListResponseDto } from './dtos/repository-list-response.dto';
import { RepositoryRefusalDto } from './dtos/repository-refusal.dto';
import { RepositoryRequestDto } from './dtos/repository-request.dto';
import { RepositoryRequestPipe } from './repository-request.pipe';
import { RepositoryService } from './repository.service';

@ApiTags('repository')
@Controller('repositories')
export class RepositoryController {
  constructor(@Inject(RepositoryService) private readonly repositoryService: RepositoryService) {}

  @Get()
  @ApiOkResponse({
    type: RepositoryListResponseDto,
    description: 'The list as Docket keeps it; GitHub is not asked',
  })
  async list(): Promise<RepositoryListResponseDto> {
    return this.repositoryService.list();
  }

  /** 200, because the repository has no address of its own here. */
  @Post()
  @HttpCode(HttpStatus.OK)
  @ApiBody({ type: RepositoryRequestDto })
  @ApiHeader(REQUEST_HEADER)
  @ApiOkResponse({
    type: CheckedRepositoryDto,
    description: 'It was read completely and is in the list now, with its name of today',
  })
  @ApiBadRequestResponse({
    description: 'Neither `owner/name` nor the address of a repository on GitHub',
  })
  @ApiForbiddenResponse({
    description: 'Not JSON, without the header, or not from the web app of Docket',
  })
  @ApiConflictResponse({
    type: RepositoryRefusalDto,
    description: 'It is in the list already, or the data is recorded',
  })
  @ApiBadGatewayResponse({
    type: RepositoryRefusalDto,
    description: 'It could not be read, and the list is as it was',
  })
  async add(
    @Body(RepositoryRequestPipe) repository: RepositoryName,
  ): Promise<CheckedRepositoryDto> {
    return this.repositoryService.add(repository);
  }

  @Delete(':owner/:name')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiParam({ name: 'owner', type: String })
  @ApiParam({ name: 'name', type: String })
  @ApiBody(EMPTY_BODY)
  @ApiHeader(REQUEST_HEADER)
  @ApiNoContentResponse({ description: 'It is not in the list, also when it was not before' })
  @ApiForbiddenResponse({
    description: 'Not JSON, without the header, or not from the web app of Docket',
  })
  @ApiConflictResponse({ type: RepositoryRefusalDto, description: 'The data is recorded' })
  async remove(@Param() { owner, name }: RepositoryName): Promise<void> {
    await this.repositoryService.remove({ owner, name });
  }
}
