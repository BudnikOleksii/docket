import { BadRequestException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';

import { MAX_COMMENT_LENGTH } from '@docket/config/src/decision/comment-text';
import { MAX_ISSUE_TITLE_LENGTH } from '@docket/config/src/decision/issue-title';

import type { IssueService } from './issue.service';

import { IssueRequestPipe } from './issue-request.pipe';
import { IssueController } from './issue.controller';

describe('IssueController', () => {
  it('creates an issue from what the body names, with its title and its text', async () => {
    const answer = { issueNumber: 12 };
    const create = vi.fn(async () => answer);
    const controller = new IssueController({ create } as unknown as IssueService);
    const address = { owner: 'owner', repo: 'demo', number: '5' };
    const request = { itemKey: 'row', title: ' Fix it ', body: ' Broken. ' };

    expect(await controller.create(address, request)).toBe(answer);
    expect(create).toHaveBeenCalledWith({ ...address, ...request });
  });
});

describe('IssueRequestPipe', () => {
  const REQUEST = { itemKey: 'row', title: 'Fix it', body: 'Broken.' };

  it.each([
    { title: ' Fix "it" ', body: '  Broken.\r\n\r\n**See** #5. ' },
    { title: 'я'.repeat(MAX_ISSUE_TITLE_LENGTH), body: 'я'.repeat(MAX_COMMENT_LENGTH) },
    { title: '<!-- afk: in a title', body: 'Broken. <!-- afk: is a marker' },
  ])('passes a request unchanged, and nothing else', (texts) => {
    const request = { ...REQUEST, ...texts };

    expect(new IssueRequestPipe().transform({ ...request, labels: ['ready'] })).toEqual(request);
  });

  it.each([
    undefined,
    null,
    [],
    {},
    { title: 'Fix it', body: 'Broken.' },
    { itemKey: 'row', body: 'Broken.' },
    { itemKey: 'row', title: 'Fix it' },
    { ...REQUEST, itemKey: 1 },
    { ...REQUEST, body: null },
    { ...REQUEST, title: '' },
    { ...REQUEST, title: '\u200B' },
    { ...REQUEST, title: 'a'.repeat(MAX_ISSUE_TITLE_LENGTH + 1) },
    { ...REQUEST, body: '' },
    { ...REQUEST, body: ' \r\n ' },
    { ...REQUEST, body: 'a'.repeat(MAX_COMMENT_LENGTH + 1) },
    { ...REQUEST, body: '<!-- afk:role=x -->' },
    { ...REQUEST, body: '\n  <!-- afk:' },
  ])('rejects %j', (body) => {
    expect(() => new IssueRequestPipe().transform(body)).toThrow(BadRequestException);
  });
});
