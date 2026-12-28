import type { NestExpressApplication } from '@nestjs/platform-express';

import { NestFactory } from '@nestjs/core';
import { join } from 'node:path';

import { AppModule } from './app/app.module';
import { getListenAddress, parseEnv } from './app/env.schema';
import { startApplication } from './app/start-application';
import { runMigrations } from './database/run-migrations';

const EXIT_FAILURE = 1;
const MIGRATIONS_FOLDER = join(__dirname, 'database', 'migrations');

const bootstrap = async (): Promise<void> => {
  const env = parseEnv();
  await runMigrations({ databaseUrl: env.DATABASE_URL, migrationsFolder: MIGRATIONS_FOLDER });

  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.enableShutdownHooks();
  await startApplication(app, getListenAddress(env));
};

bootstrap().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(EXIT_FAILURE);
});
