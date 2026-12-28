import type { FC, ReactNode } from 'react';

import { IssueControl } from '@docket/features/src/issue-create/ui/IssueControl';
import { IssueDialog } from '@docket/features/src/issue-create/ui/IssueDialog';
import { IssueNotice } from '@docket/features/src/issue-create/ui/IssueNotice';
import type { ItemIssues, UseIssuesOptions } from '@docket/features/src/issue-create/ui/use-issues';
import { useIssues } from '@docket/features/src/issue-create/ui/use-issues';
import { ItemAnswer } from '@docket/features/src/item-answer/ui/ItemAnswer';
import type { UseAnswerOptions } from '@docket/features/src/item-answer/ui/use-answer';
import { useAnswer } from '@docket/features/src/item-answer/ui/use-answer';
import type { ItemApprovalProps } from '@docket/features/src/item-approve/ui/ItemApproval';
import { ItemApproval } from '@docket/features/src/item-approve/ui/ItemApproval';
import {
  checkHasMarkPanel,
  ItemMarkPanel,
} from '@docket/features/src/item-mark-seen/ui/ItemMarkPanel';
import type {
  ItemMarks,
  UseItemMarksOptions,
} from '@docket/features/src/item-mark-seen/ui/use-item-marks';
import { useItemMarks } from '@docket/features/src/item-mark-seen/ui/use-item-marks';

export type ItemDecisionProps = Omit<ItemApprovalProps, 'children' | 'otherAction'> &
  UseAnswerOptions &
  UseItemMarksOptions &
  UseIssuesOptions & {
    /** The answer has the ticks that are not saved yet. */
    renderContent: (
      parts: Pick<ItemIssues, 'getIssue'> & Pick<ItemMarks, 'answer' | 'tick'>,
    ) => ReactNode;
  };

/** The content of the page with everything that the user can do about the item, in one panel. */
export const ItemDecision: FC<ItemDecisionProps> = ({
  drafts,
  onAnswered,
  renderContent,
  mainRef,
  ...approvalProps
}) => {
  const { answer, backendApi, owner, repo, number } = approvalProps;
  const openAnswer = useAnswer({ answer, backendApi, owner, repo, number, drafts, onAnswered });
  const {
    answer: shownAnswer,
    tick,
    ...marks
  } = useItemMarks({ answer, backendApi, owner, repo, number });

  const { getIssue, row, dialog } = useIssues({
    answer,
    backendApi,
    owner,
    repo,
    number,
    mainRef,
  });

  const renderOtherAction = (): ReactNode => {
    if (openAnswer) {
      return <ItemAnswer answer={openAnswer} />;
    }

    return checkHasMarkPanel(marks) || row !== undefined ? (
      <>
        <ItemMarkPanel marks={marks} />
        {row && <IssueNotice issue={row} />}
        {row && <IssueControl issue={row} />}
      </>
    ) : null;
  };

  return (
    <>
      <ItemApproval {...approvalProps} otherAction={renderOtherAction()}>
        {renderContent({ answer: shownAnswer, tick, getIssue })}
      </ItemApproval>
      {dialog && <IssueDialog issue={dialog} />}
    </>
  );
};
