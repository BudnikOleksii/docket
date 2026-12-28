import type { FC } from 'react';

import { useLocale } from 'use-intl';

import type { ItemIssue } from './use-issues';

import { IssueAlert } from './IssueAlert';

export interface IssueNoticeProps {
  issue: ItemIssue;
}

/** What became of the last attempt, next to "Issue" while the dialog is closed. */
export const IssueNotice: FC<IssueNoticeProps> = ({ issue: { message, pullRequestUrl } }) => {
  const locale = useLocale();

  return (
    message !== undefined && (
      // It can stand in the list of the questions, which are in the language of GitHub.
      <div lang={locale}>
        <IssueAlert message={message} pullRequestUrl={pullRequestUrl} />
      </div>
    )
  );
};
