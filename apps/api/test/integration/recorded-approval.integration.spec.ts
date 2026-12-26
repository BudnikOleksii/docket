import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { fetchWaiting } from '../helpers/approval';
import { useLiveApp } from '../helpers/live-app';

const ITEM = 'owner/supertool/229';
const HEAD_229 = '0bf46d3116ff4eeddbb121e3c4e491e8f0200156';
const HEAD_226 = 'acb761c3362572891c93eb72481303b51faeaf03';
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

describe('an approval on recorded data', () => {
  it('takes the card away until the API starts again', async () => {
    const app = await startRecorded();

    expect(await fetchWaiting(app)).toBe(BOTH_WAIT);
    expect(await app.approve({ item: ITEM, headSha: HEAD_229 })).toEqual({
      status: 200,
      answer: { headSha: HEAD_229 },
    });
    expect(await fetchWaiting(app)).toBe('230 AGENT_STOPPED');
    expect(await fetchWaiting(await startRecorded())).toBe(BOTH_WAIT);
    expect(await queryRows('select owner, name, number, head_sha, result from decision')).toEqual([
      { owner: 'owner', name: 'supertool', number: 229, head_sha: HEAD_229, result: 'APPROVED' },
    ]);
  });

  it.each([
    {
      name: 'another commit',
      item: ITEM,
      headSha: HEAD_226,
      code: 'HEAD_MOVED',
      expected: HEAD_229,
    },
    {
      name: 'a merged one',
      item: 'owner/supertool/226',
      headSha: HEAD_226,
      code: 'CLOSED',
      expected: HEAD_226,
    },
  ])('refuses $name', async ({ item, headSha, code, expected }) => {
    const app = await startRecorded();

    expect(await app.approve({ item, headSha })).toEqual({
      status: 409,
      answer: { code, headSha: expected, labelState: 'NOT_SET', gitHubFailureCode: null },
    });
    expect(await fetchWaiting(app)).toBe(BOTH_WAIT);
  });

  it('refuses the second one, and an issue', async () => {
    const app = await startRecorded();
    await app.approve({ item: ITEM, headSha: HEAD_229 });

    expect(await app.approve({ item: ITEM, headSha: HEAD_229 })).toMatchObject({
      status: 409,
      answer: { code: 'NOTHING_TO_APPROVE', labelState: 'SET' },
    });
    expect(await app.approve({ item: 'owner/supertool/230', headSha: HEAD_229 })).toMatchObject({
      status: 404,
      answer: { code: 'ITEM_NOT_KNOWN' },
    });
  });

  it.each([
    { origin: 'http://localhost:4000', status: 200 },
    { origin: 'http://127.0.0.1:4000', status: 200 },
    { origin: 'http://127.0.0.1:4100', status: 403 },
  ])('answers $status to the origin $origin', async ({ origin, status }) => {
    const app = await startRecorded();

    expect(
      await app.fetchPath({
        path: `/api/items/${ITEM}/approvals`,
        method: 'POST',
        headers: { ...app.getWritingHeaders(), origin },
        body: JSON.stringify({ headSha: HEAD_229 }),
      }),
    ).toMatchObject({ status });
  });
});
