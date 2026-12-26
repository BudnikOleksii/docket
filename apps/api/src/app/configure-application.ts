import type { INestApplication } from '@nestjs/common';
import type { IncomingMessage, ServerResponse } from 'node:http';

import type { Env } from './env.schema';

import { API_PREFIX } from './api-prefix';
import { ENV, getWebOriginList, GITHUB_SOURCE, LIVE_HOST } from './env.schema';
import { prepareWritingCheck } from './prepare-writing-check';
import { sendForbidden } from './send-forbidden';

const refuseOtherHost = (
  { headers }: IncomingMessage,
  response: ServerResponse,
  next: () => void,
): void => {
  if (headers.host === LIVE_HOST) {
    next();
  } else {
    sendForbidden(response);
  }
};

/** For every application: the running one, the one that writes `openapi.json` and the tests. */
export const configureApplication = (app: INestApplication): void => {
  const env = app.get<Env>(ENV);

  if (env.DOCKET_GITHUB === GITHUB_SOURCE.Live) {
    app.use(refuseOtherHost);
  }

  // Nest adds the parser of the body when it starts, so this runs before it.
  app.use(prepareWritingCheck(getWebOriginList(env)));
  app.setGlobalPrefix(API_PREFIX);
};
