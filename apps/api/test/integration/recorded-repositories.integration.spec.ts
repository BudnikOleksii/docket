import type { NestExpressApplication } from '@nestjs/platform-express';

import { NestFactory } from '@nestjs/core';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { AppModule } from '../../src/app/app.module';
import { startApplication } from '../../src/app/start-application';
import { LiveApp } from '../helpers/live-app';

const RECORDED = {
  isRecorded: true,
  repositoryList: [
    { owner: 'owner', name: 'supertool', readAt: '2026-12-24T13:00:00Z', failure: null },
  ],
};
const REFUSAL = {
  status: 409,
  answer: { code: 'RECORDED_DATA', repository: null, gitHubFailureCode: null },
};

describe('the list with recorded data and a database that does not answer', () => {
  let app: LiveApp | undefined = undefined;

  beforeAll(async () => {
    vi.stubEnv('DATABASE_URL', 'postgres://test:test@127.0.0.1:1/test');
    vi.stubEnv('DOCKET_GITHUB', undefined);
    const nestApp = await NestFactory.create<NestExpressApplication>(AppModule, { logger: false });
    await startApplication(nestApp, { host: '127.0.0.1', port: 0 });
    vi.unstubAllEnvs();
    app = new LiveApp(nestApp, 'http://localhost:4000');
  });

  afterAll(async () => {
    await app?.close();
  });

  it('has the recorded repository', async () => {
    expect(await app?.fetchRepositoryList()).toEqual(RECORDED);
  });

  it('comes with a connection that uses no token', async () => {
    expect(await app?.fetchConnection()).toEqual({
      isRecorded: true,
      login: null,
      failureCode: null,
      repositoryList: [],
    });
  });

  it('cannot be changed', async () => {
    expect(await app?.addRepository('owner/demo')).toEqual(REFUSAL);
    expect(await app?.removeRepository('owner/supertool')).toEqual(REFUSAL);
    expect(await app?.fetchRepositoryList()).toEqual(RECORDED);
  });
});
