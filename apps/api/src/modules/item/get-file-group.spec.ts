import { describe, expect, it } from 'vitest';

import { getFileGroup } from './get-file-group';

describe('getFileGroup', () => {
  it.each([
    ['.claude/testing/a.md', 'RULES'],
    ['docs/a.mdx', 'RULES'],
    ['scripts/afk/a.mjs', 'CODE'],
    ['scripts/afk/latest.mjs', 'CODE'],
    ['scripts/afk/contest/a.mjs', 'CODE'],
    ['scripts/afk/a.test.d/run.mjs', 'CODE'],
    ['scripts/afk/a.test.mjs', 'TESTS'],
    ['src/a.spec.ts', 'TESTS'],
    ['test/a.ts', 'TESTS'],
    ['src/tests/a.ts', 'TESTS'],
    ['src/__tests__/a.ts', 'TESTS'],
    ['scripts/afk/testing/fake.mjs', 'TESTS'],
  ])('puts %s into %s', (path, group) => {
    expect(getFileGroup({ path })).toBe(group);
  });

  it('calls a renamed file a test only when both names are', () => {
    const path = 'scripts/afk/testing/b.mjs';

    expect(getFileGroup({ path, previousPath: 'scripts/afk/b.mjs' })).toBe('CODE');
    expect(getFileGroup({ path, previousPath: 'scripts/afk/b.test.mjs' })).toBe('TESTS');
  });
});
