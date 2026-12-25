import type { FC } from 'react';

import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import type { BackendApi } from '@docket/core/src/ports/backend-api';
import { Typography } from '@docket/ui/src/typography/Typography';

import { QueueContent } from './QueueContent';
import { QueueFailure } from './QueueFailure';
import classes from './QueueScreen.module.scss';
import { QueueSkeleton } from './QueueSkeleton';
import { TopBar } from './TopBar';
import { useAgeText } from './use-age-text';
import { useQueue } from './use-queue';

export interface QueueScreenProps {
  backendApi: BackendApi;
}

export const QueueScreen: FC<QueueScreenProps> = ({ backendApi }) => {
  const translate = useTranslations(I18N_NAMESPACE.queue);
  const { queue, readAt, isError, now, timeZone, tryAgain } = useQueue(backendApi);
  const age = useAgeText({ readAt, now });

  return (
    <>
      <TopBar age={age} />
      <main className={classes['page']}>
        <Typography variant="title">{translate('title')}</Typography>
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
