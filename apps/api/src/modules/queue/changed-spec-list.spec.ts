import { describe, expect, it } from 'vitest';

import { getChangedSpecList } from './changed-spec-list';

const CODE = { path: 'packages/ui/src/button.ts', status: 'modified' };

const prepareSpec = (name: string, status = 'modified') => ({
  path: `docs/specs/${name}/spec.md`,
  status,
});

describe('getChangedSpecList', () => {
  it('returns the changed specs in alphabetical order', () => {
    const fileList = [prepareSpec('settings'), CODE, prepareSpec('categories')];

    expect(getChangedSpecList(fileList)).toEqual([
      { capability: 'categories', path: 'docs/specs/categories/spec.md' },
      { capability: 'settings', path: 'docs/specs/settings/spec.md' },
    ]);
  });

  it.each([
    ['a new spec', [prepareSpec('auth', 'added'), CODE]],
    ['only documents', [prepareSpec('auth'), { path: 'docs/brief.md', status: 'modified' }]],
    ['the spec of operations', [prepareSpec('operations'), CODE]],
    ['another file of a spec', [{ path: 'docs/specs/auth/notes.md', status: 'modified' }, CODE]],
    [
      'the delta of a change',
      [{ path: 'docs/changes/1-x/specs/auth/spec.md', status: 'modified' }, CODE],
    ],
    ['only code', [CODE]],
  ])('returns nothing for %s', (_name, fileList) => {
    expect(getChangedSpecList(fileList)).toEqual([]);
  });

  it('counts a removed spec, and a renamed one by its old name with its new path', () => {
    const renamed = {
      path: 'docs/specs/sign-in/spec.md',
      previousPath: 'docs/specs/auth/spec.md',
      status: 'renamed',
    };

    expect(getChangedSpecList([prepareSpec('import', 'removed'), renamed, CODE])).toEqual([
      { capability: 'auth', path: 'docs/specs/sign-in/spec.md' },
      { capability: 'import', path: 'docs/specs/import/spec.md' },
    ]);
  });
});
