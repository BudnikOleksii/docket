import { describe, expect, it } from 'vitest';

import type { ConnectionService } from './connection.service';

import { ConnectionController } from './connection.controller';

describe('ConnectionController', () => {
  it('passes the connection on', async () => {
    const answer = { isRecorded: true, login: null, failureCode: null, repositoryList: [] };
    const service = { check: async () => answer };
    const controller = new ConnectionController(service as unknown as ConnectionService);

    expect(await controller.check()).toBe(answer);
  });
});
