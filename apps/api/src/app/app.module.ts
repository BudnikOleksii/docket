import type { ServeStaticModuleOptions } from '@nestjs/serve-static';

import { Module } from '@nestjs/common';
import { ServeStaticModule } from '@nestjs/serve-static';

import type { Env } from './env.schema';

import { DatabaseModule } from '../database/database.module';
import { ConnectionModule } from '../modules/connection/connection.module';
import { DecisionModule } from '../modules/decision/decision.module';
import { GitHubModule } from '../modules/github/github.module';
import { HealthModule } from '../modules/health/health.module';
import { ItemModule } from '../modules/item/item.module';
import { QueueModule } from '../modules/queue/queue.module';
import { RepositoryModule } from '../modules/repository/repository.module';
import { EnvModule } from './env.module';
import { ENV, GITHUB_SOURCE } from './env.schema';
import { WEB_APP_DIRECTORY } from './web-app-directory';

const API_PATH_PATTERN = /^\/api(?:\/|$)/iu;

const prepareWebAppOptions = (env: Env): ServeStaticModuleOptions[] =>
  env.DOCKET_GITHUB === GITHUB_SOURCE.Live
    ? [{ rootPath: WEB_APP_DIRECTORY, exclude: API_PATH_PATTERN }]
    : [];

@Module({
  imports: [
    EnvModule,
    ServeStaticModule.forRootAsync({
      inject: [ENV],
      useFactory: prepareWebAppOptions,
    }),
    DatabaseModule,
    HealthModule,
    GitHubModule,
    QueueModule,
    ItemModule,
    DecisionModule,
    RepositoryModule,
    ConnectionModule,
  ],
})
export class AppModule {}
