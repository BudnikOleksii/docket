import type { NestExpressApplication } from '@nestjs/platform-express';

import { NestFactory } from '@nestjs/core';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { AppModule } from '../../src/app/app.module';
import { configureApplication } from '../../src/app/configure-application';
import { WEB_APP_DIRECTORY } from '../../src/app/web-app-directory';
import { LiveApp, TOKEN } from '../helpers/live-app';

const PAGE = '<title>Docket</title>';
const FILE = 'export {};';

vi.mock('../../src/app/web-app-directory', () => {
  const directory = mkdtempSync(join(tmpdir(), 'docket-web-'));

  return { WEB_APP_DIRECTORY: join(directory, 'dist') };
});

const startApp = async (source: 'live' | undefined): Promise<LiveApp> => {
  vi.stubEnv('DATABASE_URL', 'postgres://test:test@127.0.0.1:1/test');
  vi.stubEnv('DOCKET_GITHUB', source);
  vi.stubEnv('DOCKET_GITHUB_TOKEN', TOKEN);
  vi.stubEnv('DOCKET_REPOSITORIES', 'owner/demo');
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { logger: false });
  configureApplication(app);
  await app.listen(0, '127.0.0.1');
  vi.unstubAllEnvs();

  return new LiveApp(app);
};

beforeAll(() => {
  mkdirSync(WEB_APP_DIRECTORY);
  writeFileSync(join(WEB_APP_DIRECTORY, 'index.html'), PAGE);
  writeFileSync(join(WEB_APP_DIRECTORY, 'index.js'), FILE);
});

afterAll(() => {
  rmSync(join(WEB_APP_DIRECTORY, '..'), { recursive: true, force: true });
});

describe('the live mode', () => {
  let app: LiveApp | undefined = undefined;

  beforeAll(async () => {
    app = await startApp('live');
  });

  afterAll(async () => {
    await app?.close();
  });

  it('answers to its own host', async () => {
    expect(await app?.fetchPath({ path: '/api/health' })).toMatchObject({
      status: 503,
      body: '{"status":"degraded","database":"down"}',
    });
  });

  it.each(
    ['localhost:4100', '127.0.0.1', 'example.com:4100'].flatMap((host) =>
      ['/', '/index.js', '/api/queue', '/api/health', '/api/unknown'].map((path) => ({
        host,
        path,
      })),
    ),
  )('answers 403 to the host $host for $path', async ({ host, path }) => {
    expect(await app?.fetchPath({ host, path })).toMatchObject({
      status: 403,
      contentType: 'application/json; charset=utf-8',
      body: '{"message":"Forbidden","statusCode":403}',
    });
  });

  it.each([
    { path: '/', body: PAGE },
    { path: '/some/page', body: PAGE },
    { path: '/index.js', body: FILE },
  ])('serves the web app at $path', async ({ path, body }) => {
    expect(await app?.fetchPath({ path })).toMatchObject({ status: 200, body });
  });

  it.each(['/api/unknown', '/api', '/API/unknown'])(
    'answers 404 in JSON to the unknown address %s',
    async (path) => {
      expect(await app?.fetchPath({ path })).toMatchObject({
        status: 404,
        contentType: 'application/json; charset=utf-8',
        body: expect.stringContaining('"statusCode":404'),
      });
    },
  );
});

describe('the mode without DOCKET_GITHUB', () => {
  it('answers with the recorded data to every host and serves no web app', async () => {
    const app = await startApp(undefined);
    // Unlike the queue, an open item needs no database.
    const path = '/api/items/owner/supertool/229';

    expect(await app.fetchPath({ path: '/' })).toMatchObject({ status: 404 });
    expect(await app.fetchPath({ path, host: 'localhost:4001' })).toMatchObject({
      status: 200,
      body: expect.stringContaining('"readAt":"2026-12-24T13:00:00Z"'),
    });
    await app.close();
  });
});
