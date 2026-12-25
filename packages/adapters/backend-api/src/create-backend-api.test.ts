import type { RequestListener, Server } from 'node:http';
import type { AddressInfo } from 'node:net';

import { createServer } from 'node:http';
import { afterEach, describe, expect, it } from 'vitest';

import { createBackendApi } from './create-backend-api';

const ANSWER = { repositoryList: [], waitingList: [], dayList: [] };
const TIME_ZONE = 'Europe/Kyiv';
const SHORT_LIMIT_MS = 50;
const OK = 200;
const NOT_FOUND = 404;

let server: Server | undefined = undefined;

const startServer = async (listener: RequestListener): Promise<string> => {
  const started = createServer(listener);
  server = started;
  await new Promise<void>((resolve) => {
    started.listen({ port: 0, host: '127.0.0.1' }, resolve);
  });

  return `http://127.0.0.1:${(started.address() as AddressInfo).port}`;
};

const stopServer = async (): Promise<void> => {
  const running = server;
  server = undefined;

  if (running !== undefined) {
    await new Promise((resolve) => {
      running.close(resolve);
    });
  }
};

afterEach(stopServer);

describe('createBackendApi', () => {
  it('asks for the queue of the time zone and returns the answer', async () => {
    const urlList: (string | undefined)[] = [];
    const baseUrl = await startServer((request, response) => {
      urlList.push(request.url);
      response.setHeader('Content-Type', 'application/json');
      response.end(JSON.stringify(ANSWER));
    });

    const answer = await createBackendApi({ baseUrl }).fetchQueue({ timeZone: TIME_ZONE });

    expect(answer).toEqual(ANSWER);
    expect(urlList).toEqual(['/api/queue?timeZone=Europe%2FKyiv']);
  });

  it.each([{ statusCode: 400 }, { statusCode: 500 }, { statusCode: 502 }])(
    'rejects when the API answers $statusCode',
    async ({ statusCode }) => {
      const baseUrl = await startServer((_request, response) => {
        response.statusCode = statusCode;
        response.end();
      });

      await expect(
        createBackendApi({ baseUrl }).fetchQueue({ timeZone: TIME_ZONE }),
      ).rejects.toBeDefined();
    },
  );

  it('rejects when nothing answers', async () => {
    const baseUrl = await startServer(() => undefined);
    await stopServer();

    await expect(
      createBackendApi({ baseUrl }).fetchQueue({ timeZone: TIME_ZONE }),
    ).rejects.toBeDefined();
  });

  it.each<{ state: string; listener: RequestListener }>([
    { state: 'takes the request and never answers', listener: () => undefined },
    {
      state: 'never ends its answer',
      listener: (_request, response) => {
        response.setHeader('Content-Type', 'application/json');
        response.write('{');
      },
    },
  ])('rejects after the time limit when the API $state', async ({ listener }) => {
    const baseUrl = await startServer(listener);

    await expect(
      createBackendApi({ baseUrl, timeLimitMs: SHORT_LIMIT_MS }).fetchQueue({
        timeZone: TIME_ZONE,
        signal: new AbortController().signal,
      }),
    ).rejects.toMatchObject({ name: 'TimeoutError' });
  });

  it('stops the request when the caller gives up', async () => {
    const baseUrl = await startServer(() => undefined);

    await expect(
      createBackendApi({ baseUrl }).fetchQueue({
        timeZone: TIME_ZONE,
        signal: AbortSignal.abort(),
      }),
    ).rejects.toMatchObject({ name: 'AbortError' });
  });
});

describe('fetchItem', () => {
  const ITEM = { owner: 'owner', repo: 'demo', number: '5' };
  const NOT_KNOWN = { code: 'ITEM_NOT_KNOWN', repository: null };

  const fetchFrom = async (statusCode: number, body: unknown) => {
    const urlList: (string | undefined)[] = [];
    const baseUrl = await startServer((request, response) => {
      urlList.push(request.url);
      response.writeHead(statusCode, { 'Content-Type': 'application/json' });
      response.end(JSON.stringify(body));
    });

    return { urlList, promise: createBackendApi({ baseUrl }).fetchItem(ITEM) };
  };

  it('asks for the item of the address and returns the answer', async () => {
    const { urlList, promise } = await fetchFrom(OK, { number: 5 });

    expect(await promise).toEqual({ number: 5 });
    expect(urlList).toEqual(['/api/items/owner/demo/5']);
  });

  it('returns the answer that the item is not known', async () => {
    const { promise } = await fetchFrom(NOT_FOUND, NOT_KNOWN);

    expect(await promise).toEqual(NOT_KNOWN);
  });

  it.each([
    { statusCode: 404, body: { statusCode: 404, message: 'Cannot GET' } },
    { statusCode: 404, body: null },
    { statusCode: 500, body: { statusCode: 500 } },
  ])('rejects when the API answers $statusCode with $body', async ({ statusCode, body }) => {
    const { promise } = await fetchFrom(statusCode, body);

    await expect(promise).rejects.not.toHaveProperty('code');
  });

  it('rejects after the time limit', async () => {
    const baseUrl = await startServer(() => undefined);

    await expect(
      createBackendApi({ baseUrl, timeLimitMs: SHORT_LIMIT_MS }).fetchItem(ITEM),
    ).rejects.toMatchObject({ name: 'TimeoutError' });
  });
});
