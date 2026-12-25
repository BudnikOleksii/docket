import { describe, expect, it } from 'vitest';

import { checkIsPullRequest } from './check-is-pull-request';

describe('checkIsPullRequest', () => {
  it.each([
    { url: 'https://github.com/owner/supertool/pull/230', isPullRequest: true },
    { url: 'https://github.com/owner/supertool/issues/230', isPullRequest: false },
    { url: 'https://github.com/pull/230/issues/230', isPullRequest: false },
    { url: 'https://github.com/owner/pull/issues/7', isPullRequest: false },
  ])('is $isPullRequest for $url', ({ url, isPullRequest }) => {
    expect(checkIsPullRequest(url)).toBe(isPullRequest);
  });
});
