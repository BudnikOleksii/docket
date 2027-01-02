import type { FC } from 'react';

import { useFormatter, useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import type { ApiProblem } from '@docket/core/src/primitives/api-problem/api-problem';
import { Alert } from '@docket/ui/src/alert/Alert';

import { ApiProblemText } from './ApiProblemText';
import { DATA_TIME_FORMAT } from './data-time-format';

export interface ApiFailureProps {
  problem: ApiProblem;
  hasOlderData: boolean;
  readAt: Date | undefined;
  onTryAgain: () => void;
}

const SENTENCE_SEPARATOR = ' ';

/** Why a request of a screen failed, and from when its data is if there is any. */
export const ApiFailure: FC<ApiFailureProps> = ({ problem, hasOlderData, readAt, onTryAgain }) => {
  const translate = useTranslations(I18N_NAMESPACE.item);
  const format = useFormatter();

  return (
    <Alert
      action={{ label: translate('failure.tryAgain'), onClick: onTryAgain }}
      tone={hasOlderData ? 'warning' : 'error'}
    >
      <ApiProblemText problem={problem} />
      {readAt !== undefined && (
        <>
          {SENTENCE_SEPARATOR}
          {translate('repositoryFailure.dataOf', {
            time: format.dateTime(readAt, DATA_TIME_FORMAT),
          })}
        </>
      )}
    </Alert>
  );
};
