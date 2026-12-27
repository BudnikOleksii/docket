import type { LocalGitHub, LocalIssue, LocalPull } from './local-github';

import { prepareStoppedIssue } from './live-queue';

export const TEXT = '  Accept both.\r\n\r\n**Go on.** ';

export const RESUMED = { status: 200, answer: { isResumed: true } };

export const POSTED = { status: 200, answer: { isResumed: false } };

/** `owner/demo` has the issue #6 with `needs human`, unless `issue` says something else. */
export const setStoppedIssue = (
  github: LocalGitHub,
  issue: Partial<LocalIssue> = {},
  pullList: LocalPull[] = [],
): void => {
  github.repositoryByName.set('owner/demo', {
    pullList,
    issueList: [prepareStoppedIssue(issue)],
  });
};

/** The issue #6 with `needs input` since 11:00. */
export const setQuestion = (github: LocalGitHub, pullList: LocalPull[] = []): void => {
  const labelEventList = [{ labelName: 'needs input', createdAt: '2026-12-24T11:00:00Z' }];
  setStoppedIssue(github, { labelNameList: ['needs input'], labelEventList }, pullList);
};

const ISSUE_NUMBER = 6;

export const getIssue = (github: LocalGitHub): LocalIssue => {
  const issue = github.findItem(ISSUE_NUMBER);

  if (issue === undefined) {
    throw new Error('The local GitHub has no issue #6');
  }

  return issue;
};
