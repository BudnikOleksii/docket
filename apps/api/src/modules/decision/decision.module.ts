import { Module } from '@nestjs/common';

import { GitHubModule } from '../github/github.module';
import { QueueModule } from '../queue/queue.module';
import { SeenModule } from '../seen/seen.module';
import { CommentService } from './comment.service';
import { DecisionController } from './decision.controller';
import { DecisionRepository } from './decision.repository';
import { DecisionService } from './decision.service';
import { MarkService } from './mark.service';

@Module({
  imports: [GitHubModule, QueueModule, SeenModule],
  controllers: [DecisionController],
  providers: [DecisionService, CommentService, MarkService, DecisionRepository],
})
export class DecisionModule {}
