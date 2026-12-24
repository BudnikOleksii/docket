import { describe, expect, it } from 'vitest';

import { getChangedCapabilityList } from './changed-capability-list';

const CODE = { path: 'packages/ui/src/button.ts', status: 'modified' };

const prepareSpec = (name: string, status = 'modified') => ({
  path: `docs/specs/${name}/spec.md`,
  status,
});

describe('getChangedCapabilityList', () => {
  it('returns the changed specs in alphabetical order', () => {
    const fileList = [prepareSpec('settings'), CODE, prepareSpec('categories')];

    expect(getChangedCapabilityList(fileList)).toEqual(['categories', 'settings']);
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
    expect(getChangedCapabilityList(fileList)).toEqual([]);
  });

  it('counts a removed and a renamed spec, which existed before', () => {
    const renamed = {
      path: 'docs/specs/sign-in/spec.md',
      previousPath: 'docs/specs/auth/spec.md',
      status: 'renamed',
    };

    expect(getChangedCapabilityList([prepareSpec('import', 'removed'), renamed, CODE])).toEqual([
      'auth',
      'import',
    ]);
  });
});
