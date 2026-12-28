import type { NestExpressApplication } from '@nestjs/platform-express';
import type { IncomingMessage, ServerResponse } from 'node:http';

import { MAX_COMMENT_LENGTH } from '@docket/config/src/decision/comment-text';
import { MAX_ISSUE_TITLE_LENGTH } from '@docket/config/src/decision/issue-title';

import type { Env } from './env.schema';

import { API_PREFIX } from './api-prefix';
import { ENV, getWebOriginList, GITHUB_SOURCE, LIVE_HOST } from './env.schema';
import { prepareWritingCheck } from './prepare-writing-check';
import { sendForbidden } from './send-forbidden';

// The longest form of a character in JSON is `\\u0000`.
const MAX_JSON_CHARACTER_BYTES = 6;
const OTHER_BODY_BYTES = 1024;
const MAX_BODY_BYTES =
  (MAX_COMMENT_LENGTH + MAX_ISSUE_TITLE_LENGTH) * MAX_JSON_CHARACTER_BYTES + OTHER_BODY_BYTES;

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
export const configureApplication = (app: NestExpressApplication): void => {
  const env = app.get<Env>(ENV);

  if (env.DOCKET_GITHUB === GITHUB_SOURCE.Live) {
    app.use(refuseOtherHost);
  }

  // Before the parser, so nobody else can make the API read a long body.
  app.use(prepareWritingCheck(getWebOriginList(env)));
  app.useBodyParser('json', { limit: MAX_BODY_BYTES });
  app.setGlobalPrefix(API_PREFIX);
};
