import type { RequestListener, Server } from 'node:http';
import type { AddressInfo } from 'node:net';

import { createServer } from 'node:http';
import { afterEach, describe, expect, it } from 'vitest';

import { createBackendApi } from './create-backend-api';

const ANSWER = { repositoryList: [], dayList: [] };
const TIME_ZONE = 'Europe/Kyiv';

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
