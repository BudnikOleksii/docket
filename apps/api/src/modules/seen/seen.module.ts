import { Module } from '@nestjs/common';

import { SeenRepository } from './seen.repository';
import { SeenService } from './seen.service';

@Module({
  providers: [SeenService, SeenRepository],
  exports: [SeenService],
})
export class SeenModule {}
