import type { FC } from 'react';

import type { BackendApi } from '@docket/core/src/ports/backend-api';
import { AgeBar } from '@docket/entities/src/item/ui/AgeBar';
import { ApiFailure } from '@docket/entities/src/item/ui/ApiFailure';
import type { ItemLinkProps } from '@docket/entities/src/item/ui/item-link-props';
import { useAgeText } from '@docket/entities/src/item/ui/use-age-text';

import type { OpenDays } from '../lib/open-days';

import { QueueContent } from './QueueContent';
import classes from './QueueScreen.module.scss';
import { QueueSkeleton } from './QueueSkeleton';
import { useQueue } from './use-queue';
import { WaitingHeading } from './WaitingHeading';

export interface QueueScreenProps {
  backendApi: Pick<BackendApi, 'fetchQueue'>;
  ItemLink: FC<ItemLinkProps>;
  openDays: OpenDays;
}

export const QueueScreen: FC<QueueScreenProps> = ({ backendApi, ItemLink, openDays }) => {
  const { queue, readAt, isError, now, timeZone, tryAgain } = useQueue(backendApi);
  const age = useAgeText({ readAt, now });

  return (
    <>
      <AgeBar age={age} />
      <main className={classes['page']}>
        <WaitingHeading queue={queue} />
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
