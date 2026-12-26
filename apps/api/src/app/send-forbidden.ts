import type { ServerResponse } from 'node:http';

import { ForbiddenException } from '@nestjs/common';

/** For a middleware, which runs before Nest handles exceptions. */
export const sendForbidden = (response: ServerResponse): void => {
  const refusal = new ForbiddenException();
  response.writeHead(refusal.getStatus(), { 'content-type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(refusal.getResponse()));
};
