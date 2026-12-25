import { describe, expect, it, vi } from 'vitest';

import type { QueueService } from './queue.service';

import { QueueController } from './queue.controller';

describe('QueueController', () => {
  it('returns the queue for the time zone of the request', async () => {
    const answer = { repositoryList: [], waitingList: [], dayList: [] };
    const list = vi.fn(async () => answer);
    const controller = new QueueController({ list } as unknown as QueueService);

    expect(await controller.list('Europe/Kyiv')).toBe(answer);
    expect(list).toHaveBeenCalledWith('Europe/Kyiv');
  });
});
