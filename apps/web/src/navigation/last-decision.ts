import type { QueueScreenProps } from '@docket/surfaces/src/queue/ui/QueueScreen';

import { startNewQueuePlace } from './queue-place';

export type Decision = NonNullable<QueueScreenProps['decision']>;

let lastDecision: Decision | undefined = undefined;

/** For the next opening of the queue. In the history "back" and a reload would show it again. */
export const setLastDecision = (decision: Decision): void => {
  lastDecision = decision;
  startNewQueuePlace();
};

/** Once: the queue that opens after this one gets nothing. */
export const takeLastDecision = (): Decision | undefined => {
  const decision = lastDecision;
  lastDecision = undefined;

  return decision;
};
