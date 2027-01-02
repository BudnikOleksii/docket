import type { FC, ReactNode } from 'react';

import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import { REPOSITORY_FAILURE_CODE } from '@docket/config/src/repository/repository-failure-code';
import type { ConnectionResponseDto } from '@docket/core/src/api-contract/types.gen';
import type { ApiProblem } from '@docket/core/src/primitives/api-problem/api-problem';
import { ApiProblemText } from '@docket/entities/src/item/ui/ApiProblemText';
import { Alert, ALERT_TONE } from '@docket/ui/src/alert/Alert';
import { Button, BUTTON_VARIANT } from '@docket/ui/src/button/Button';
import { Typography } from '@docket/ui/src/typography/Typography';

import classes from './ConnectionFailure.module.scss';

export interface ConnectionFailureProps {
  /** Null when the request to the API failed. */
  code: ConnectionResponseDto['failureCode'];
  /** Why it failed. */
  problem: ApiProblem | undefined;
  isChecking: boolean;
  onCheckAgain: () => void;
}

const SENTENCE_SEPARATOR = ' ';

const MESSAGE_KEY_BY_CODE = {
  [REPOSITORY_FAILURE_CODE.GitHubNotAnswering]: 'gitHubNotAnswering',
  [REPOSITORY_FAILURE_CODE.TokenRefused]: 'tokenRefused',
  [REPOSITORY_FAILURE_CODE.LimitReached]: 'limitReached',
  [REPOSITORY_FAILURE_CODE.AccessDenied]: 'noLogin',
  [REPOSITORY_FAILURE_CODE.ConfigNotReadable]: 'noLogin',
  [REPOSITORY_FAILURE_CODE.AnswerNotReadable]: 'noLogin',
} as const;

const formatCode = (chunks: ReactNode): ReactNode => (
  <Typography as="code" variant="code">
    {chunks}
  </Typography>
);

/** Why nothing is known, with a button that stays in its place while the connection is checked. */
export const ConnectionFailure: FC<ConnectionFailureProps> = ({
  code,
  problem,
  isChecking,
  onCheckAgain,
}) => {
  const translate = useTranslations(`${I18N_NAMESPACE.settings}.connection`);

  return (
    <div className={classes['failure']}>
      <Alert
        tone={code === REPOSITORY_FAILURE_CODE.TokenRefused ? ALERT_TONE.Error : ALERT_TONE.Warning}
      >
        {problem !== undefined && (
          <>
            <ApiProblemText problem={problem} />
            {SENTENCE_SEPARATOR}
            {translate('failure.notKnown')}
          </>
        )}
        {code !== null &&
          translate.rich(`failure.${MESSAGE_KEY_BY_CODE[code]}`, { code: formatCode })}
      </Alert>
      <Button aria-disabled={isChecking} variant={BUTTON_VARIANT.Outline} onClick={onCheckAgain}>
        {translate(isChecking ? 'checking' : 'checkAgain')}
      </Button>
    </div>
  );
};
