import { Module } from '@nestjs/common';

import { QueueModule } from '../queue/queue.module';
import { ItemController } from './item.controller';
import { ItemService } from './item.service';

@Module({
  imports: [QueueModule],
  controllers: [ItemController],
  providers: [ItemService],
})
export class ItemModule {}
