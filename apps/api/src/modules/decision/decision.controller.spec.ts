import { BadRequestException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';

import type { DecisionService } from './decision.service';

import { ApproveRequestPipe } from './approve-request.pipe';
import { DecisionController } from './decision.controller';

const HEAD = '98b3f4cbbbeb24f8336597e57186ec8e37f265f7';
const SHORT_HEAD = '98b3f4c';

describe('DecisionController', () => {
  it('approves the item of the address with the commit of the body', async () => {
    const answer = { headSha: HEAD };
    const approve = vi.fn(async () => answer);
    const controller = new DecisionController({ approve } as unknown as DecisionService);

    const address = { owner: 'owner', repo: 'demo', number: '5' };

    expect(await controller.approve(address, { headSha: HEAD })).toBe(answer);
    expect(approve).toHaveBeenCalledWith({ ...address, headSha: HEAD });
  });
});

describe('ApproveRequestPipe', () => {
  it('passes the full SHA and nothing else', () => {
    expect(new ApproveRequestPipe().transform({ headSha: HEAD, more: 1 })).toEqual({
      headSha: HEAD,
    });
  });

  it.each([
    undefined,
    null,
    [],
    {},
    { headSha: SHORT_HEAD },
    { headSha: `${HEAD}0` },
    { headSha: `${HEAD}\n` },
    { headSha: HEAD.toUpperCase() },
    { headSha: [HEAD] },
  ])('rejects %j', (body) => {
    expect(() => new ApproveRequestPipe().transform(body)).toThrow(BadRequestException);
  });
});
