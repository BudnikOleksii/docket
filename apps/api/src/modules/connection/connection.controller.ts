import { Controller, Get, Inject } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';

import { ConnectionService } from './connection.service';
import { ConnectionResponseDto } from './dtos/connection-response.dto';

@ApiTags('connection')
@Controller('connection')
export class ConnectionController {
  constructor(@Inject(ConnectionService) private readonly connectionService: ConnectionService) {}

  @Get()
  @ApiOkResponse({
    type: ConnectionResponseDto,
    description: 'What the token can do now, also when GitHub refuses it; GitHub is only read',
  })
  async check(): Promise<ConnectionResponseDto> {
    return this.connectionService.check();
  }
}
