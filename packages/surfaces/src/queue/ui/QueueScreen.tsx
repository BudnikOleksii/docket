import type { FC } from 'react';

import type { BackendApi } from '@docket/core/src/ports/backend-api';
import type { ScreenLinks } from '@docket/entities/src/item/ui/AgeBar';
import { AgeBar } from '@docket/entities/src/item/ui/AgeBar';
import { ApiFailure } from '@docket/entities/src/item/ui/ApiFailure';
import type { ItemLinkProps } from '@docket/entities/src/item/ui/item-link-props';
import { useAgeText } from '@docket/entities/src/item/ui/use-age-text';
import type { PostedAnswer } from '@docket/features/src/item-answer/ui/use-answer';
import type { Approval } from '@docket/features/src/item-approve/ui/use-approval';
import { useRowMarks } from '@docket/features/src/item-mark-seen/ui/use-row-marks';

import type { OpenDays } from '../lib/open-days';

import { DecisionMessage } from './DecisionMessage';
import { NoRepository } from './NoRepository';
import { QueueContent } from './QueueContent';
import classes from './QueueScreen.module.scss';
import { QueueSkeleton } from './QueueSkeleton';
import { useDecisionFocus } from './use-decision-focus';
import { useQueue } from './use-queue';
import { WaitingHeading } from './WaitingHeading';

export interface QueueScreenProps extends ScreenLinks {
  backendApi: Pick<BackendApi, 'fetchQueue' | 'markSeen' | 'unmarkSeen'>;
  ItemLink: FC<ItemLinkProps>;
  openDays: OpenDays;
  /** What was approved or answered right before the queue opened. */
  decision?: Approval | PostedAnswer | undefined;
}

const EMPTY_LENGTH = 0;

export const QueueScreen: FC<QueueScreenProps> = ({
  backendApi,
  QueueLink,
  SettingsLink,
  ItemLink,
  openDays,
  decision,
}) => {
  const { queue, readAt, isError, problem, now, timeZone, tryAgain } = useQueue(backendApi);
  const { headingRef, focusedCard } = useDecisionFocus({
    nextFocus: decision?.nextFocus,
    queue,
    isError,
  });
  const rowMarks = useRowMarks(backendApi);
  const age = useAgeText({ readAt, now });

  return (
    <>
      <AgeBar QueueLink={QueueLink} SettingsLink={SettingsLink} age={age} openScreen="queue" />
      <main className={classes['page']}>
        <WaitingHeading headingRef={headingRef} queue={queue} />
        {decision !== undefined && (
          <div className={classes['message']}>
            <DecisionMessage decision={decision} />
          </div>
        )}
        {isError && (
          <div className={classes['failure']}>
            <ApiFailure
              problem={problem}
              hasOlderData={queue !== undefined}
              readAt={readAt}
              onTryAgain={tryAgain}
            />
          </div>
        )}
        {queue === undefined && !isError && <QueueSkeleton />}
        {queue?.repositoryList.length === EMPTY_LENGTH && (
          <NoRepository SettingsLink={SettingsLink} />
        )}
        {queue !== undefined && queue.repositoryList.length > EMPTY_LENGTH && (
          <QueueContent
            ItemLink={ItemLink}
            age={age}
            focusedCard={focusedCard}
            now={now}
            openDays={openDays}
            queue={queue}
            rowMarks={rowMarks}
            timeZone={timeZone}
          />
        )}
      </main>
    </>
  );
};
