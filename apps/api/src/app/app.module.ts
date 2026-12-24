import { Module } from '@nestjs/common';

import { DatabaseModule } from '../database/database.module';
import { GitHubModule } from '../modules/github/github.module';
import { HealthModule } from '../modules/health/health.module';
import { QueueModule } from '../modules/queue/queue.module';
import { EnvModule } from './env.module';

@Module({ imports: [EnvModule, DatabaseModule, HealthModule, GitHubModule, QueueModule] })
export class AppModule {}
