import type { FC } from 'react';

import { AnsweredMessage } from '@docket/features/src/item-answer/ui/AnsweredMessage';
import type { PostedAnswer } from '@docket/features/src/item-answer/ui/use-answer';
import { ApprovedMessage } from '@docket/features/src/item-approve/ui/ApprovedMessage';
import type { Approval } from '@docket/features/src/item-approve/ui/use-approval';

export interface DecisionMessageProps {
  decision: Approval | PostedAnswer;
}

export const DecisionMessage: FC<DecisionMessageProps> = ({ decision }) =>
  'headSha' in decision ? (
    <ApprovedMessage
      headSha={decision.headSha}
      number={decision.number}
      repositoryName={decision.repositoryName}
    />
  ) : (
    <AnsweredMessage
      isResumed={decision.isResumed}
      number={decision.number}
      repositoryName={decision.repositoryName}
    />
  );
