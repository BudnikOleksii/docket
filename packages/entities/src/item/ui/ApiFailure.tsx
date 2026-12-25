import type { FC } from 'react';

import { useFormatter, useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import { Alert } from '@docket/ui/src/alert/Alert';

import { DATA_TIME_FORMAT } from './data-time-format';

export interface ApiFailureProps {
  hasOlderData: boolean;
  readAt: Date | undefined;
  onTryAgain: () => void;
}

export const ApiFailure: FC<ApiFailureProps> = ({ hasOlderData, readAt, onTryAgain }) => {
  const translate = useTranslations(`${I18N_NAMESPACE.item}.failure`);
  const format = useFormatter();

  return (
    <Alert
      action={{ label: translate('tryAgain'), onClick: onTryAgain }}
      tone={hasOlderData ? 'warning' : 'error'}
    >
      {readAt === undefined
        ? translate('noAnswer')
        : translate('olderData', {
            time: format.dateTime(readAt, DATA_TIME_FORMAT),
          })}
    </Alert>
  );
};
