import type { NestExpressApplication } from '@nestjs/platform-express';

import { NestFactory } from '@nestjs/core';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { AppModule } from './app/app.module';
import { configureApplication } from './app/configure-application';
import { buildOpenApiDocument } from './app/openapi';

const JSON_INDENT = 2;
const EXIT_FAILURE = 1;
const OUTPUT_PATH = join(__dirname, '..', 'openapi.json');

// No database is needed: the application never listens, and the pool connects on its first query.
const emitOpenApi = async (): Promise<void> => {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { logger: ['error'] });
  configureApplication(app);
  writeFileSync(
    OUTPUT_PATH,
    `${JSON.stringify(buildOpenApiDocument(app), undefined, JSON_INDENT)}\n`,
  );
  await app.close();
};

emitOpenApi().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(EXIT_FAILURE);
});
