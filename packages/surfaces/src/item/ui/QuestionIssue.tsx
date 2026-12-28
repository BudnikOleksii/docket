import type { FC } from 'react';

import { IssueControl } from '@docket/features/src/issue-create/ui/IssueControl';
import { IssueNotice } from '@docket/features/src/issue-create/ui/IssueNotice';
import type { ItemIssue } from '@docket/features/src/issue-create/ui/use-issues';

import classes from './Questions.module.scss';

export interface QuestionIssueProps {
  issue: ItemIssue | undefined;
  questionId: string;
}

/** Two places in the grid of a question: "Issue" beside its text, and a message below both. */
export const QuestionIssue: FC<QuestionIssueProps> = ({ issue, questionId }) =>
  issue && (
    <>
      <IssueControl issue={issue} questionId={questionId} />
      {issue.message !== undefined && (
        <div className={classes['notice']}>
          <IssueNotice issue={issue} />
        </div>
      )}
    </>
  );
