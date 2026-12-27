import type { FC, ReactNode } from 'react';

import { ItemAnswer } from '@docket/features/src/item-answer/ui/ItemAnswer';
import type { UseAnswerOptions } from '@docket/features/src/item-answer/ui/use-answer';
import { useAnswer } from '@docket/features/src/item-answer/ui/use-answer';
import type { ItemApprovalProps } from '@docket/features/src/item-approve/ui/ItemApproval';
import { ItemApproval } from '@docket/features/src/item-approve/ui/ItemApproval';

export type ItemDecisionProps = Omit<ItemApprovalProps, 'otherAction'> & UseAnswerOptions;

/** The content of the page with everything that the user can do about the item, in one panel. */
export const ItemDecision: FC<ItemDecisionProps> = ({
  drafts,
  onAnswered,
  children,
  ...approvalProps
}) => {
  const { answer, backendApi, owner, repo, number } = approvalProps;
  const openAnswer = useAnswer({ answer, backendApi, owner, repo, number, drafts, onAnswered });

  const renderAnswer = (): ReactNode => openAnswer && <ItemAnswer answer={openAnswer} />;

  return (
    <ItemApproval {...approvalProps} otherAction={renderAnswer()}>
      {children}
    </ItemApproval>
  );
};
