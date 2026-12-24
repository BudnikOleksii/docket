import { Controller, Get, Inject, Query } from '@nestjs/common';
import { ApiBadRequestResponse, ApiOkResponse, ApiQuery, ApiTags } from '@nestjs/swagger';

import { QueueResponseDto } from './dtos/queue-response.dto';
import { QueueService } from './queue.service';
import { TimeZonePipe } from './time-zone.pipe';

@ApiTags('queue')
@Controller('queue')
export class QueueController {
  constructor(@Inject(QueueService) private readonly queueService: QueueService) {}

  @Get()
  @ApiQuery({
    name: 'timeZone',
    type: String,
    description: 'IANA time zone',
    example: 'Europe/Kyiv',
  })
  @ApiOkResponse({ type: QueueResponseDto })
  @ApiBadRequestResponse({ description: 'The time zone is missing or unknown' })
  async list(@Query('timeZone', TimeZonePipe) timeZone: string): Promise<QueueResponseDto> {
    return this.queueService.list(timeZone);
  }
}
