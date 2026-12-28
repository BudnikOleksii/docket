import { Module } from '@nestjs/common';

import { GitHubModule } from '../github/github.module';
import { QueueModule } from '../queue/queue.module';
import { SeenModule } from '../seen/seen.module';
import { CommentService } from './comment.service';
import { DecisionController } from './decision.controller';
import { DecisionRepository } from './decision.repository';
import { DecisionService } from './decision.service';
import { IssueStepsService } from './issue-steps.service';
import { IssueController } from './issue.controller';
import { IssueService } from './issue.service';
import { MarkService } from './mark.service';

@Module({
  imports: [GitHubModule, QueueModule, SeenModule],
  controllers: [DecisionController, IssueController],
  providers: [
    DecisionService,
    CommentService,
    MarkService,
    IssueService,
    IssueStepsService,
    DecisionRepository,
  ],
})
export class DecisionModule {}
