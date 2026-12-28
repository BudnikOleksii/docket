import { BadRequestException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';

import type { RepositoryService } from './repository.service';

import { RepositoryRequestPipe } from './repository-request.pipe';
import { RepositoryController } from './repository.controller';

const DEMO = { owner: 'owner', name: 'demo' };

describe('RepositoryController', () => {
  it('passes the list, an adding and a removal on', async () => {
    const answer = { isRecorded: false, repositoryList: [] };
    const added = { ...DEMO, readAt: '2026-12-24T13:00:00.000Z', failure: null };
    const service = {
      list: vi.fn(async () => answer),
      add: vi.fn(async () => added),
      remove: vi.fn(),
    };
    const controller = new RepositoryController(service as unknown as RepositoryService);

    expect(await controller.list()).toBe(answer);
    expect(await controller.add(DEMO)).toBe(added);
    expect(service.add).toHaveBeenCalledWith(DEMO);

    await controller.remove(DEMO);

    expect(service.remove).toHaveBeenCalledWith(DEMO);
  });
});

describe('RepositoryRequestPipe', () => {
  it.each(['owner/demo', ' https://github.com/owner/demo.git '])('reads %j', (repository) => {
    expect(new RepositoryRequestPipe().transform({ repository })).toEqual(DEMO);
  });

  it.each([
    undefined,
    null,
    [],
    {},
    'owner/demo',
    { repository: null },
    { repository: 5 },
    { repository: ['owner/demo'] },
    { repository: '' },
    { repository: 'demo' },
    { repository: 'owner/..' },
    { repository: 'https://example.com/owner/demo' },
    { repository: 'https://github.com/owner/demo/pull/5' },
  ])('rejects %j', (body) => {
    expect(() => new RepositoryRequestPipe().transform(body)).toThrow(BadRequestException);
  });
});
