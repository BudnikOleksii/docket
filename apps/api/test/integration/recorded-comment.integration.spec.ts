import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { fetchWaiting } from '../helpers/approval';
import { POSTED, RESUMED, TEXT } from '../helpers/comment';
import { useLiveApp } from '../helpers/live-app';

const STORY = 'owner/supertool/230';
const PULL = 'owner/supertool/229';
const HEAD_229 = '0bf46d3116ff4eeddbb121e3c4e491e8f0200156';
const BOTH_WAIT = '229 APPROVAL_NEEDED, 230 AGENT_STOPPED';

const { startRecorded, queryRows } = useLiveApp();

beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => {
      throw new Error('Recorded data must not use the network');
    }),
  );
});

afterEach(() => {
  expect(fetch).not.toHaveBeenCalled();
  vi.unstubAllGlobals();
});

describe('an answer on recorded data', () => {
  it('takes the card of the story away until the API starts again', async () => {
    const app = await startRecorded();

    expect(await fetchWaiting(app)).toBe(BOTH_WAIT);
    expect(await app.comment({ item: STORY, body: TEXT, resume: true })).toEqual(RESUMED);
    expect(await fetchWaiting(app)).toBe('229 APPROVAL_NEEDED');
    expect(await app.fetchIssue(STORY)).toMatchObject({ item: { reason: null } });
    expect(await fetchWaiting(await startRecorded())).toBe(BOTH_WAIT);
    expect(await queryRows('select kind, name, number, head_sha, result from decision')).toEqual([
      { kind: 'COMMENT', name: 'supertool', number: 230, head_sha: null, result: 'POSTED' },
    ]);
  });

  it('is a comment on the pull request, which can still be approved', async () => {
    const app = await startRecorded();

    expect(await app.comment({ item: PULL, body: TEXT, resume: false })).toEqual(POSTED);
    expect(await fetchWaiting(app)).toBe('230 AGENT_STOPPED');
    expect(await app.fetchItem(PULL)).toMatchObject({
      item: { reason: { code: 'APPROVAL_NEEDED' } },
    });
    expect(await app.approve({ item: PULL, headSha: HEAD_229 })).toMatchObject({ status: 200 });
    expect(await fetchWaiting(app)).toBe('230 AGENT_STOPPED');
  });

  it.each([
    { item: PULL, resume: true, status: 409, code: 'NOT_AN_ISSUE' },
    { item: 'owner/supertool/226', resume: false, status: 409, code: 'CLOSED' },
    { item: 'owner/supertool/999', resume: false, status: 404, code: 'ITEM_NOT_KNOWN' },
    { item: 'owner/other/230', resume: true, status: 404, code: 'ITEM_NOT_KNOWN' },
  ])('refuses $item with $code', async ({ item, resume, status, code }) => {
    const app = await startRecorded();

    expect(await app.comment({ item, body: TEXT, resume })).toMatchObject({
      status,
      answer: { code, commentState: 'NOT_POSTED', gitHubFailureCode: null },
    });
    expect(await fetchWaiting(app)).toBe(BOTH_WAIT);
  });
});
