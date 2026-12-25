import { describe, expect, it } from 'vitest';

import { getFileUrl } from './get-file-url';

const OPTIONS = {
  repository: { owner: 'owner', name: 'demo' },
  pullRequest: { url: 'https://github.com/owner/demo/pull/5', headSha: 'abc' },
};

describe('getFileUrl', () => {
  it('leads to the file at the head commit, each part of the path encoded', () => {
    const file = { path: 'scripts/afk/big file#1?.json', status: 'modified' };

    expect(getFileUrl({ ...OPTIONS, file })).toBe(
      'https://github.com/owner/demo/blob/abc/scripts/afk/big%20file%231%3F.json',
    );
  });

  it('leads to the diff of the pull request for a deleted file', () => {
    const file = { path: 'scripts/afk/a.mjs', status: 'removed' };

    expect(getFileUrl({ ...OPTIONS, file })).toBe('https://github.com/owner/demo/pull/5/files');
  });
});
