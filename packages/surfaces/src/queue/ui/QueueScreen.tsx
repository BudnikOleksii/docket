import type { FC } from 'react';

import type { BackendApi } from '@docket/core/src/ports/backend-api';
import { AgeBar } from '@docket/entities/src/item/ui/AgeBar';
import { ApiFailure } from '@docket/entities/src/item/ui/ApiFailure';
import type { ItemLinkProps } from '@docket/entities/src/item/ui/item-link-props';
import { useAgeText } from '@docket/entities/src/item/ui/use-age-text';
import { ApprovedMessage } from '@docket/features/src/item-approve/ui/ApprovedMessage';
import type { Approval } from '@docket/features/src/item-approve/ui/use-approval';

import type { OpenDays } from '../lib/open-days';

import { QueueContent } from './QueueContent';
import classes from './QueueScreen.module.scss';
import { QueueSkeleton } from './QueueSkeleton';
import { useApprovalFocus } from './use-approval-focus';
import { useQueue } from './use-queue';
import { WaitingHeading } from './WaitingHeading';

export interface QueueScreenProps {
  backendApi: Pick<BackendApi, 'fetchQueue'>;
  ItemLink: FC<ItemLinkProps>;
  openDays: OpenDays;
  /** What was approved right before the queue opened. */
  approval?: Approval | undefined;
}

export const QueueScreen: FC<QueueScreenProps> = ({ backendApi, ItemLink, openDays, approval }) => {
  const { queue, readAt, isError, now, timeZone, tryAgain } = useQueue(backendApi);
  const { headingRef, focusedCard } = useApprovalFocus({
    nextFocus: approval?.nextFocus,
    queue,
    isError,
  });
  const age = useAgeText({ readAt, now });

  return (
    <>
      <AgeBar age={age} />
      <main className={classes['page']}>
        <WaitingHeading headingRef={headingRef} queue={queue} />
        {approval !== undefined && (
          <div className={classes['message']}>
            <ApprovedMessage
              headSha={approval.headSha}
              number={approval.number}
              repositoryName={approval.repositoryName}
            />
          </div>
        )}
        {isError && (
          <div className={classes['failure']}>
            <ApiFailure hasOlderData={queue !== undefined} readAt={readAt} onTryAgain={tryAgain} />
          </div>
        )}
        {queue === undefined && !isError && <QueueSkeleton />}
        {queue !== undefined && (
          <QueueContent
            ItemLink={ItemLink}
            age={age}
            focusedCard={focusedCard}
            now={now}
            openDays={openDays}
            queue={queue}
            timeZone={timeZone}
          />
        )}
      </main>
    </>
  );
};
