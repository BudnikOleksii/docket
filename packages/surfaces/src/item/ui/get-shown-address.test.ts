import { describe, expect, it } from 'vitest';

import { getShownAddress } from './get-shown-address';

describe('getShownAddress', () => {
  it('has the code in the place of a hidden character in the name and in the number', () => {
    expect(getShownAddress({ repo: 'super\u202Etool', number: '22\u200B9' })).toEqual({
      repository: 'superU+202Etool',
      number: '22U+200B9',
    });
  });

  it('leaves every other address as it is', () => {
    expect(getShownAddress({ repo: 'supertool', number: '229' })).toEqual({
      repository: 'supertool',
      number: '229',
    });
  });
});
