import { describe, expect, it } from 'vitest';

import { prepareProof } from './prepare-proof';

const COMMIT = { repository: { owner: 'owner', name: 'demo' }, sha: 'abc' };
const BLOB_URL = 'https://github.com/owner/demo/blob/abc';

describe('prepareProof', () => {
  it.each([
    ['src/a.ts:4', { path: 'src/a.ts', startLine: 4, endLine: 4 }, 'src/a.ts#L4'],
    ['src/a.ts:4-4', { path: 'src/a.ts', startLine: 4, endLine: 4 }, 'src/a.ts#L4'],
    [
      'src/[id]/a#b.ts:4-9',
      { path: 'src/[id]/a#b.ts', startLine: 4, endLine: 9 },
      'src/%5Bid%5D/a%23b.ts#L4-L9',
    ],
    ['docs/a.md:3', { path: 'docs/a.md', startLine: 3, endLine: 3 }, 'docs/a.md?plain=1#L3'],
    [
      'docs/a.mdx:3-12',
      { path: 'docs/a.mdx', startLine: 3, endLine: 12 },
      'docs/a.mdx?plain=1#L3-L12',
    ],
  ])('makes a place of %s', (text, place, address) => {
    expect(prepareProof({ ...COMMIT, text })).toEqual({
      kind: 'FILE',
      text,
      place: { ...place, url: `${BLOB_URL}/${address}` },
    });
  });

  it.each(['CI', 'DIFF', 'REPORT'])('knows %s', (text) => {
    expect(prepareProof({ ...COMMIT, text })).toEqual({ kind: text, text, place: null });
  });

  it.each([
    'see the PR body',
    'see src/a.ts:4',
    'src/a.ts',
    'src/a.ts:0',
    'src/a.ts:9-4',
    'src/a.ts:4:2',
    'https://example.com/a:4',
    'ci',
    'FILE',
    'OTHER',
    '',
  ])('keeps the other text "%s" without an address', (text) => {
    expect(prepareProof({ ...COMMIT, text })).toEqual({ kind: 'OTHER', text, place: null });
  });
});
