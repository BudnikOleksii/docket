import type { INestApplication } from '@nestjs/common';
import type { IncomingMessage, ServerResponse } from 'node:http';

import { ForbiddenException } from '@nestjs/common';

import type { Env } from './env.schema';

import { API_PREFIX } from './api-prefix';
import { ENV, GITHUB_SOURCE, LIVE_HOST } from './env.schema';

const refuseOtherHost = (
  { headers }: IncomingMessage,
  response: ServerResponse,
  next: () => void,
): void => {
  if (headers.host === LIVE_HOST) {
    next();

    return;
  }

  const refusal = new ForbiddenException();
  response.writeHead(refusal.getStatus(), { 'content-type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(refusal.getResponse()));
};

/** For every application: the running one, the one that writes `openapi.json` and the tests. */
export const configureApplication = (app: INestApplication): void => {
  if (app.get<Env>(ENV).DOCKET_GITHUB === GITHUB_SOURCE.Live) {
    app.use(refuseOtherHost);
  }

  app.setGlobalPrefix(API_PREFIX);
};
