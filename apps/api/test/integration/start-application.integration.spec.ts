import type { NestExpressApplication } from '@nestjs/platform-express';

import { NestFactory } from '@nestjs/core';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { AppModule } from '../../src/app/app.module';
import { startApplication } from '../../src/app/start-application';
import { TOKEN } from '../helpers/live-app';

describe('the start in live mode with a database that does not answer', () => {
  let app: NestExpressApplication | undefined = undefined;

  afterEach(async () => {
    vi.unstubAllEnvs();
    await app?.close();
  });

  it('fails at the import of the repositories, before the API accepts requests', async () => {
    vi.stubEnv('DATABASE_URL', 'postgres://test:test@127.0.0.1:1/test');
    vi.stubEnv('DOCKET_GITHUB', 'live');
    vi.stubEnv('DOCKET_GITHUB_TOKEN', TOKEN);
    vi.stubEnv('DOCKET_REPOSITORIES', 'owner/demo');
    app = await NestFactory.create<NestExpressApplication>(AppModule, { logger: false });

    await expect(startApplication(app, { host: '127.0.0.1', port: 0 })).rejects.toThrow();
    expect(app.getHttpServer()).toMatchObject({ listening: false });
  });
});
