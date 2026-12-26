import type { QueueScreenProps } from '@docket/surfaces/src/queue/ui/QueueScreen';

type Approval = NonNullable<QueueScreenProps['approval']>;

const ONE = 1;

let lastApproval: Approval | undefined = undefined;
let approvalCount = 0;

/** For the next opening of the queue. In the history "back" and a reload would show it again. */
export const setLastApproval = (approval: Approval): void => {
  lastApproval = approval;
  approvalCount += ONE;
};

/** Once: the queue that opens after this one gets nothing. */
export const takeLastApproval = (): Approval | undefined => {
  const approval = lastApproval;
  lastApproval = undefined;

  return approval;
};

/** Since the tab was opened. */
export const getApprovalCount = (): number => approvalCount;
