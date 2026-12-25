import type { FC } from 'react';

import { useFormatter, useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import { REPOSITORY_FAILURE_CODE } from '@docket/config/src/repository/repository-failure-code';
import type { CheckedRepositoryDto } from '@docket/core/src/api-contract/types.gen';
import { Alert, ALERT_TONE } from '@docket/ui/src/alert/Alert';

import { DATA_TIME_FORMAT } from './data-time-format';

export interface RepositoryFailureProps {
  repository: Pick<CheckedRepositoryDto, 'name' | 'readAt'>;
  failure: NonNullable<CheckedRepositoryDto['failure']>;
}

const SENTENCE_SEPARATOR = ' ';

const MESSAGE_KEY_BY_CODE = {
  [REPOSITORY_FAILURE_CODE.GitHubNotAnswering]: 'gitHubNotAnswering',
  [REPOSITORY_FAILURE_CODE.TokenRefused]: 'tokenRefused',
  [REPOSITORY_FAILURE_CODE.LimitReached]: 'limitReached',
  [REPOSITORY_FAILURE_CODE.AccessDenied]: 'accessDenied',
  [REPOSITORY_FAILURE_CODE.ConfigNotReadable]: 'configNotReadable',
  [REPOSITORY_FAILURE_CODE.AnswerNotReadable]: 'answerNotReadable',
} as const;

/** What is wrong with a repository now, and from when its data is if there is any. */
export const RepositoryFailure: FC<RepositoryFailureProps> = ({
  repository: { name, readAt },
  failure: { code, limitEndsAt },
}) => {
  const translate = useTranslations(`${I18N_NAMESPACE.item}.repositoryFailure`);
  const format = useFormatter();
  const failureText =
    limitEndsAt === null
      ? translate(MESSAGE_KEY_BY_CODE[code], { repository: name })
      : translate('limitReachedUntil', {
          time: format.dateTime(new Date(limitEndsAt), { hour: 'numeric', minute: '2-digit' }),
        });

  return (
    <Alert tone={ALERT_TONE.Warning}>
      {failureText}
      {readAt !== null && (
        <>
          {SENTENCE_SEPARATOR}
          {translate('dataOf', { time: format.dateTime(new Date(readAt), DATA_TIME_FORMAT) })}
        </>
      )}
    </Alert>
  );
};
