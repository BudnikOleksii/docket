import type { INestApplication } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { StartedTestContainer } from 'testcontainers';

import { Test } from '@nestjs/testing';
import { resolve } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { AppModule } from '../../src/app/app.module';
import { configureApplication } from '../../src/app/configure-application';
import { ENV } from '../../src/app/env.schema';
import { runMigrations } from '../../src/database/run-migrations';
import {
  CONTAINER_START_TIMEOUT_MS,
  getDatabaseUrl,
  startPostgresContainer,
} from '../helpers/postgres-container';

const MIGRATIONS_FOLDER = resolve(process.cwd(), 'src/database/migrations');
const CLOSED_PORT_URL = 'postgres://test:test@127.0.0.1:1/test';

const startApp = async (databaseUrl: string): Promise<INestApplication> => {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(ENV)
    .useValue({ DOCKET_GITHUB: 'fixture', PORT: 0, DATABASE_URL: databaseUrl })
    .compile();
  const app = moduleRef.createNestApplication<NestExpressApplication>();
  configureApplication(app);
  await app.listen(0, '127.0.0.1');

  return app;
};

const fetchHealth = async (app: INestApplication) => {
  const response = await fetch(`${await app.getUrl()}/api/health`);

  return { status: response.status, body: await response.json() };
};

describe('GET /api/health', () => {
  let container: StartedTestContainer | undefined = undefined;

  beforeAll(async () => {
    container = await startPostgresContainer();
  }, CONTAINER_START_TIMEOUT_MS);

  afterAll(async () => {
    await container?.stop();
  });

  it('answers 200 on a migrated database', async () => {
    if (container === undefined) {
      throw new Error('PostgreSQL did not start');
    }

    const databaseUrl = getDatabaseUrl(container);
    await runMigrations({ databaseUrl, migrationsFolder: MIGRATIONS_FOLDER });
    const app = await startApp(databaseUrl);

    expect(await fetchHealth(app)).toEqual({
      status: 200,
      body: { status: 'ok', database: 'up' },
    });
    await app.close();
  });

  it('answers 503 when the database does not answer', async () => {
    const app = await startApp(CLOSED_PORT_URL);

    expect(await fetchHealth(app)).toEqual({
      status: 503,
      body: { status: 'degraded', database: 'down' },
    });
    await app.close();
  });
});
