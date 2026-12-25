import type { FC } from 'react';

import { useFormatter, useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import { Alert } from '@docket/ui/src/alert/Alert';

export interface QueueFailureProps {
  hasOlderData: boolean;
  readAt: Date | undefined;
  onTryAgain: () => void;
}

export const QueueFailure: FC<QueueFailureProps> = ({ hasOlderData, readAt, onTryAgain }) => {
  const translate = useTranslations(`${I18N_NAMESPACE.queue}.failure`);
  const format = useFormatter();

  return (
    <Alert
      action={{ label: translate('tryAgain'), onClick: onTryAgain }}
      tone={hasOlderData ? 'warning' : 'error'}
    >
      {readAt === undefined
        ? translate('noAnswer')
        : translate('olderData', {
            time: format.dateTime(readAt, {
              day: 'numeric',
              month: 'long',
              hour: 'numeric',
              minute: '2-digit',
            }),
          })}
    </Alert>
  );
};
