import type { NestExpressApplication } from '@nestjs/platform-express';

import { NestFactory } from '@nestjs/core';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { MAX_COMMENT_LENGTH } from '@docket/config/src/decision/comment-text';
import { MAX_ISSUE_TITLE_LENGTH } from '@docket/config/src/decision/issue-title';

import { AppModule } from '../../src/app/app.module';
import { configureApplication } from '../../src/app/configure-application';
import { LiveApp, TOKEN } from '../helpers/live-app';

const UNKNOWN_PATH = '/api/unknown';
const FORBIDDEN = {
  status: 403,
  contentType: 'application/json; charset=utf-8',
  body: '{"message":"Forbidden","statusCode":403}',
};
const LONGEST_COMMENT = { body: 'я'.repeat(MAX_COMMENT_LENGTH) };
const HASH_LENGTH = 64;
// The key of a question is a SHA-256, sometimes with its count.
const LONGEST_ISSUE = {
  ...LONGEST_COMMENT,
  itemKey: `${'f'.repeat(HASH_LENGTH)}-100`,
  title: 'я'.repeat(MAX_ISSUE_TITLE_LENGTH),
};
const LONGEST_BODY_LIST = [
  { name: 'a comment', fields: LONGEST_COMMENT },
  { name: 'an issue', fields: LONGEST_ISSUE },
].flatMap(({ name, fields }) => {
  const body = JSON.stringify(fields);

  return [
    { name: `${name} as it is`, body },
    { name: `${name} with escapes`, body: body.replaceAll('я', String.raw`\u044f`) },
  ];
});
const LIVE_ORIGIN = 'http://127.0.0.1:4100';

const startApp = async (source: 'fixture' | 'live'): Promise<LiveApp> => {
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

const prepareHeaders = (origin: string, changes: Record<string, string | undefined> = {}) =>
  Object.fromEntries(
    Object.entries({
      'content-type': 'application/json',
      'x-docket-request': '1',
      origin,
      ...changes,
    }).flatMap(([name, value]) => (value === undefined ? [] : [[name, value]])),
  );

describe.each([
  {
    source: 'live' as const,
    originList: [LIVE_ORIGIN],
    foreignOriginList: ['http://localhost:4100', 'http://localhost:4000', 'http://127.0.0.1:4000'],
  },
  {
    source: 'fixture' as const,
    originList: ['http://localhost:4000', 'http://127.0.0.1:4000'],
    foreignOriginList: [LIVE_ORIGIN, 'http://localhost:4001'],
  },
])(
  'a request that writes, with the source $source',
  ({ source, originList, foreignOriginList }) => {
    const [ownOrigin = ''] = originList;
    let app: LiveApp | undefined = undefined;

    const send = async (headers: Record<string, string>, { method = 'POST', body = '{}' } = {}) =>
      app?.fetchPath({ path: UNKNOWN_PATH, method, headers, body });

    beforeAll(async () => {
      app = await startApp(source);
    });

    afterAll(async () => {
      await app?.close();
    });

    it.each(originList)('passes with everything and the origin %s', async (origin) => {
      expect(await send(prepareHeaders(origin))).toMatchObject({ status: 404 });
    });

    it.each(['application/json; charset=utf-8', 'Application/JSON'])(
      'passes with the media type %s',
      async (contentType) => {
        expect(
          await send(prepareHeaders(ownOrigin, { 'content-type': contentType })),
        ).toMatchObject({ status: 404 });
      },
    );

    it.each([
      { name: 'without a media type', changes: { 'content-type': undefined } },
      { name: 'as text', changes: { 'content-type': 'text/plain' } },
      { name: 'as JSON of another kind', changes: { 'content-type': 'application/json-seq' } },
      {
        name: 'as a text that names JSON',
        changes: { 'content-type': 'text/plain; application/json' },
      },
      { name: 'without the header', changes: { 'x-docket-request': undefined } },
      { name: 'with another value of the header', changes: { 'x-docket-request': 'true' } },
      { name: 'without an origin', changes: { origin: undefined } },
      ...['null', 'https://example.com', `${ownOrigin}.example.com`, ...foreignOriginList].map(
        (origin) => ({ name: `with the origin ${origin}`, changes: { origin } }),
      ),
    ])('gets 403 $name', async ({ changes }) => {
      expect(await send(prepareHeaders(ownOrigin, changes))).toMatchObject(FORBIDDEN);
    });

    it.each(['PUT', 'PATCH', 'DELETE'])('gets 403 with the method %s too', async (method) => {
      expect(await send({}, { method })).toMatchObject(FORBIDDEN);
    });

    it('gets 403 before its body is read', async () => {
      const body = '{"not JSON';

      expect(await send(prepareHeaders('null'), { body })).toMatchObject(FORBIDDEN);
      expect(await send(prepareHeaders(ownOrigin), { body })).toMatchObject({ status: 400 });
    });
  },
);

describe.each(['live', 'fixture'] as const)(
  'a change of the list of repositories, with the source %s',
  (source) => {
    it.each([
      { method: 'POST', path: '/api/repositories', body: '{"repository":"owner/other"}' },
      { method: 'DELETE', path: '/api/repositories/owner/demo', body: '{}' },
    ])('gets 403 at $method $path without one of the three', async (request) => {
      const app = await startApp(source);
      const origin = source === 'live' ? LIVE_ORIGIN : 'http://localhost:4000';
      const answerList = await Promise.all(
        [
          { 'content-type': 'text/plain' },
          { 'x-docket-request': undefined },
          { origin: 'https://example.com' },
        ].map(async (changes) =>
          app.fetchPath({ ...request, headers: prepareHeaders(origin, changes) }),
        ),
      );

      expect(answerList).toMatchObject([FORBIDDEN, FORBIDDEN, FORBIDDEN]);

      await app.close();
    });
  },
);

describe('a request that reads', () => {
  it.each(['live', 'fixture'] as const)('needs none of it with the source %s', async (source) => {
    const app = await startApp(source);
    const headers = { origin: 'https://example.com' };

    expect(await app.fetchPath({ path: '/api/health', headers })).toMatchObject({ status: 503 });

    await app.close();
  });
});

describe('the longest text', () => {
  it.each(LONGEST_BODY_LIST)('fits into a body, $name', async ({ body }) => {
    const app = await startApp('live');
    const request = { path: UNKNOWN_PATH, method: 'POST', body };

    expect(await app.fetchPath({ ...request, headers: prepareHeaders(LIVE_ORIGIN) })).toMatchObject(
      { status: 404 },
    );
    expect(await app.fetchPath({ ...request, headers: prepareHeaders('null') })).toMatchObject(
      FORBIDDEN,
    );

    await app.close();
  });
});
