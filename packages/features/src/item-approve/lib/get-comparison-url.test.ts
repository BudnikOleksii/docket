import { expect, it } from 'vitest';

import { getComparisonUrl } from './get-comparison-url';

it('compares the two commits directly, in the repository of the pull request', () => {
  expect(
    getComparisonUrl({
      pullRequestUrl: 'https://github.com/owner/supertool/pull/229',
      readSha: 'aaa',
      newSha: 'bbb',
    }),
  ).toBe('https://github.com/owner/supertool/compare/aaa..bbb');
});
