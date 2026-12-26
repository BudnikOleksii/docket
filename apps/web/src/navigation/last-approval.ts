import type { QueueScreenProps } from '@docket/surfaces/src/queue/ui/QueueScreen';

import { startNewQueuePlace } from './queue-place';

type Approval = NonNullable<QueueScreenProps['approval']>;

let lastApproval: Approval | undefined = undefined;

/** For the next opening of the queue. In the history "back" and a reload would show it again. */
export const setLastApproval = (approval: Approval): void => {
  lastApproval = approval;
  startNewQueuePlace();
};

/** Once: the queue that opens after this one gets nothing. */
export const takeLastApproval = (): Approval | undefined => {
  const approval = lastApproval;
  lastApproval = undefined;

  return approval;
};
