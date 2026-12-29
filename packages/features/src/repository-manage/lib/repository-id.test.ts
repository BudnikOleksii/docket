import { describe, expect, it } from 'vitest';

import { checkIsListed } from './repository-id';

const LIST = [{ owner: 'Owner', name: 'Demo' }];

describe('checkIsListed', () => {
  it.each([
    { owner: 'owner', name: 'demo', expected: true },
    { owner: 'owner', name: 'demo-2', expected: false },
    { owner: 'other', name: 'demo', expected: false },
  ])('says $expected for $owner/$name', ({ expected, ...repository }) => {
    expect(checkIsListed(repository, LIST)).toBe(expected);
  });
});
