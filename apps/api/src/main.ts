import type { NestExpressApplication } from '@nestjs/platform-express';

import { NestFactory } from '@nestjs/core';
import { join } from 'node:path';

import { AppModule } from './app/app.module';
import { configureApplication } from './app/configure-application';
import { getListenAddress, parseEnv } from './app/env.schema';
import { runMigrations } from './database/run-migrations';
import { RepositoryImportService } from './modules/github/repository-import.service';

const EXIT_FAILURE = 1;
const MIGRATIONS_FOLDER = join(__dirname, 'database', 'migrations');

const bootstrap = async (): Promise<void> => {
  const env = parseEnv();
  const { host, port } = getListenAddress(env);
  await runMigrations({ databaseUrl: env.DATABASE_URL, migrationsFolder: MIGRATIONS_FOLDER });

  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  configureApplication(app);
  app.enableShutdownHooks();
  await app.get(RepositoryImportService).importOnce();
  await app.listen(port, host);
};

bootstrap().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(EXIT_FAILURE);
});
