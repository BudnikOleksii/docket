import { Module } from '@nestjs/common';

import { GitHubModule } from '../github/github.module';
import { SeenModule } from '../seen/seen.module';
import { QueueController } from './queue.controller';
import { QueueService } from './queue.service';

@Module({
  imports: [GitHubModule, SeenModule],
  controllers: [QueueController],
  providers: [QueueService],
  exports: [QueueService],
})
export class QueueModule {}
