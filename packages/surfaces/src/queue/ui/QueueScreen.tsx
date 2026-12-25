import type { FC } from 'react';

import type { BackendApi } from '@docket/core/src/ports/backend-api';

import { QueueContent } from './QueueContent';
import { QueueFailure } from './QueueFailure';
import classes from './QueueScreen.module.scss';
import { QueueSkeleton } from './QueueSkeleton';
import { TopBar } from './TopBar';
import { useAgeText } from './use-age-text';
import { useQueue } from './use-queue';
import { WaitingHeading } from './WaitingHeading';

export interface QueueScreenProps {
  backendApi: BackendApi;
}

export const QueueScreen: FC<QueueScreenProps> = ({ backendApi }) => {
  const { queue, readAt, isError, now, timeZone, tryAgain } = useQueue(backendApi);
  const age = useAgeText({ readAt, now });

  return (
    <>
      <TopBar age={age} />
      <main className={classes['page']}>
        <WaitingHeading queue={queue} />
        {isError && (
          <div className={classes['failure']}>
            <QueueFailure
              hasOlderData={queue !== undefined}
              readAt={readAt}
              onTryAgain={tryAgain}
            />
          </div>
        )}
        {queue === undefined && !isError && <QueueSkeleton />}
        {queue !== undefined && (
          <QueueContent age={age} now={now} queue={queue} timeZone={timeZone} />
        )}
      </main>
    </>
  );
};
