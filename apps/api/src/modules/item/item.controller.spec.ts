import { describe, expect, it, vi } from 'vitest';

import type { ItemService } from './item.service';

import { ItemController } from './item.controller';

describe('ItemController', () => {
  it('returns the item of the address', async () => {
    const answer = { number: 5 };
    const find = vi.fn(async () => answer);
    const controller = new ItemController({ find } as unknown as ItemService);

    expect(await controller.find('owner', 'demo', '5')).toBe(answer);
    expect(find).toHaveBeenCalledWith({ owner: 'owner', repo: 'demo', number: '5' });
  });
});
