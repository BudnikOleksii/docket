import { NestFactory } from '@nestjs/core';
import { join } from 'node:path';

import { API_PREFIX } from './app/api-prefix';
import { AppModule } from './app/app.module';
import { parseEnv } from './app/env.schema';
import { runMigrations } from './database/run-migrations';

const LOOPBACK_HOST = '127.0.0.1';
const EXIT_FAILURE = 1;
const MIGRATIONS_FOLDER = join(__dirname, 'database', 'migrations');

const bootstrap = async (): Promise<void> => {
  const { DATABASE_URL, PORT } = parseEnv();
  await runMigrations({ databaseUrl: DATABASE_URL, migrationsFolder: MIGRATIONS_FOLDER });

  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix(API_PREFIX);
  app.enableShutdownHooks();
  await app.listen(PORT, LOOPBACK_HOST);
};

bootstrap().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(EXIT_FAILURE);
});
