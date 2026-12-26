import type { IncomingMessage, ServerResponse } from 'node:http';

import { sendForbidden } from './send-forbidden';

type Middleware = (request: IncomingMessage, response: ServerResponse, next: () => void) => void;

const READING_METHOD_SET = new Set(['GET', 'HEAD', 'OPTIONS']);
const JSON_MEDIA_TYPE = 'application/json';
const REQUEST_HEADER_VALUE = '1';

const getMediaType = (contentType = ''): string =>
  contentType.replace(/;.*$/su, '').trim().toLowerCase();

/**
 * A page of another origin cannot send the header without asking first, and nobody answers that
 * question, because CORS stays off.
 */
export const prepareWritingCheck =
  (originList: readonly string[]): Middleware =>
  ({ method = '', headers }, response, next) => {
    const isAllowed =
      READING_METHOD_SET.has(method) ||
      (getMediaType(headers['content-type']) === JSON_MEDIA_TYPE &&
        headers['x-docket-request'] === REQUEST_HEADER_VALUE &&
        headers.origin !== undefined &&
        originList.includes(headers.origin));

    if (isAllowed) {
      next();
    } else {
      sendForbidden(response);
    }
  };
