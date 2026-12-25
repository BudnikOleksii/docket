import { describe, expect, it } from 'vitest';

import { getFileDiffUrl } from './get-file-diff-url';

const URL = 'https://github.com/owner/supertool/pull/196';

describe('getFileDiffUrl', () => {
  it.each([
    ['categories', '665b38eee73f738032db5f0674f551ab5927b5c97583c4ebec60e27cca8bb527'],
    ['settings', 'a81f8e3f915aad220de4db5ed8dfe1f07c646e48749bc79960f01536af712ced'],
  ])('leads to the diff of the spec %s of the recorded #196', (name, hash) => {
    expect(getFileDiffUrl({ url: URL, path: `docs/specs/${name}/spec.md` })).toBe(
      `${URL}/files#diff-${hash}`,
    );
  });
});
