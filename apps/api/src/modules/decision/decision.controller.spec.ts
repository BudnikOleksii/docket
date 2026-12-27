import { BadRequestException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';

import { MAX_COMMENT_LENGTH } from '@docket/config/src/decision/comment-text';

import type { CommentService } from './comment.service';
import type { DecisionService } from './decision.service';
import type { MarkService } from './mark.service';

import { ApproveRequestPipe } from './approve-request.pipe';
import { CommentRequestPipe } from './comment-request.pipe';
import { DecisionController } from './decision.controller';

const HEAD = '98b3f4cbbbeb24f8336597e57186ec8e37f265f7';
const SHORT_HEAD = '98b3f4c';

describe('DecisionController', () => {
  it('approves the item of the address with the commit of the body', async () => {
    const answer = { headSha: HEAD };
    const approve = vi.fn(async () => answer);
    const controller = new DecisionController(
      { approve } as unknown as DecisionService,
      {} as unknown as CommentService,
      {} as unknown as MarkService,
    );

    const address = { owner: 'owner', repo: 'demo', number: '5' };

    expect(await controller.approve(address, { headSha: HEAD })).toBe(answer);
    expect(approve).toHaveBeenCalledWith({ ...address, headSha: HEAD });
  });

  it('comments on the item of the address with the text of the body', async () => {
    const answer = { isResumed: true };
    const comment = vi.fn(async () => answer);
    const controller = new DecisionController(
      {} as unknown as DecisionService,
      { comment } as unknown as CommentService,
      {} as unknown as MarkService,
    );
    const address = { owner: 'owner', repo: 'demo', number: '6' };

    expect(await controller.comment(address, { body: ' Yes. ', resume: true })).toBe(answer);
    expect(comment).toHaveBeenCalledWith({ ...address, body: ' Yes. ', isResuming: true });
  });

  it('marks and takes back what the address names, and answers with nothing', async () => {
    const markService = { mark: vi.fn(), unmark: vi.fn() };
    const controller = new DecisionController(
      {} as unknown as DecisionService,
      {} as unknown as CommentService,
      markService as unknown as MarkService,
    );
    const address = { owner: 'owner', repo: 'demo', number: '5', itemKey: 'row' };

    expect(await controller.markSeen(address)).toBeUndefined();
    expect(markService.mark).toHaveBeenCalledWith(address);
    expect(markService.unmark).not.toHaveBeenCalled();

    expect(await controller.unmarkSeen(address)).toBeUndefined();
    expect(markService.unmark).toHaveBeenCalledWith(address);
  });
});

describe('CommentRequestPipe', () => {
  it.each([
    { body: '  Accept both.\r\n\r\n**Go on.** ', resume: true },
    { body: 'Yes. <!-- afk: is a marker', resume: false },
    { body: '<!-- note --> Yes.', resume: false },
    { body: null, resume: true },
  ])('passes %j unchanged, and nothing else', (request) => {
    expect(new CommentRequestPipe().transform({ ...request, more: 1 })).toEqual(request);
  });

  it.each([
    undefined,
    null,
    [],
    {},
    { body: 'Yes.' },
    { resume: true },
    { body: 'Yes.', resume: 'true' },
    { body: ['Yes.'], resume: true },
    { body: '\u200B', resume: true },
    { body: '\n  <!-- afk:', resume: true },
    { body: 'a'.repeat(MAX_COMMENT_LENGTH + 1), resume: true },
    { body: null, resume: false },
  ])('rejects %j', (body) => {
    expect(() => new CommentRequestPipe().transform(body)).toThrow(BadRequestException);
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
