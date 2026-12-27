import { Module } from '@nestjs/common';

import { GitHubModule } from '../github/github.module';
import { QueueModule } from '../queue/queue.module';
import { CommentService } from './comment.service';
import { DecisionController } from './decision.controller';
import { DecisionRepository } from './decision.repository';
import { DecisionService } from './decision.service';

@Module({
  imports: [GitHubModule, QueueModule],
  controllers: [DecisionController],
  providers: [DecisionService, CommentService, DecisionRepository],
})
export class DecisionModule {}
