import { describe, expect, it } from 'vitest';

import { prepareSeenKeyFinder } from './seen-keys';

const MARK = { owner: 'owner', name: 'demo', number: 5, itemKey: 'row' };

describe('prepareSeenKeyFinder', () => {
  it('gives the keys of one pull request, whatever the case of its repository is', () => {
    const findSeenKeys = prepareSeenKeyFinder([
      MARK,
      { ...MARK, itemKey: 'a' },
      { ...MARK, number: 6, itemKey: 'b' },
      { ...MARK, name: 'other', itemKey: 'c' },
      { ...MARK, owner: 'stranger', itemKey: 'd' },
    ]);

    expect(findSeenKeys({ owner: 'Owner', name: 'Demo' }, MARK.number)).toEqual(
      new Set(['row', 'a']),
    );
  });

  it('gives no key without a mark', () => {
    expect(prepareSeenKeyFinder([])({ owner: 'owner', name: 'demo' }, MARK.number)).toEqual(
      new Set(),
    );
  });
});
