import { expect, it } from 'vitest';

import { getIssueListUrl, getIssueUrl } from './get-issue-url';

const PULL_REQUEST_URL = 'https://github.com/owner/supertool/pull/196';
const ISSUE_NUMBER = 232;

it('finds the issue and all of them in the repository of the pull request', () => {
  expect(getIssueUrl(PULL_REQUEST_URL, ISSUE_NUMBER)).toBe(
    'https://github.com/owner/supertool/issues/232',
  );
  expect(getIssueListUrl(PULL_REQUEST_URL)).toBe('https://github.com/owner/supertool/issues');
});
