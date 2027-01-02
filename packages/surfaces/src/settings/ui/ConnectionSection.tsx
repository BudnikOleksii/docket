import type { FC } from 'react';

import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import type { RepositoryName } from '@docket/config/src/repository/repository-name';
import type { BackendApi } from '@docket/core/src/ports/backend-api';
import { Skeleton } from '@docket/ui/src/skeleton/Skeleton';
import { Typography } from '@docket/ui/src/typography/Typography';

import { ConnectionDetails } from './ConnectionDetails';
import { ConnectionFailure } from './ConnectionFailure';
import classes from './ConnectionSection.module.scss';
import { useConnection } from './use-connection';
import { useHeadingFocus } from './use-heading-focus';

export interface ConnectionSectionProps {
  backendApi: Pick<BackendApi, 'fetchConnection'>;
  /** The list of the page: another one has another connection. */
  repositoryList: readonly RepositoryName[];
}

export const ConnectionSection: FC<ConnectionSectionProps> = ({ backendApi, repositoryList }) => {
  const translate = useTranslations(`${I18N_NAMESPACE.settings}.connection`);
  const { answer, problem, isChecking, checkAgain } = useConnection(backendApi, repositoryList);
  const { headingRef, handleFocus, handleBlur } = useHeadingFocus('button');
  const failureCode = answer?.failureCode ?? null;

  return (
    <section className={classes['section']} onBlur={handleBlur} onFocus={handleFocus}>
      <Typography ref={headingRef} tabIndex={-1} variant="section">
        {translate('title')}
      </Typography>
      {(problem !== undefined || failureCode !== null) && (
        <ConnectionFailure
          code={failureCode}
          problem={problem}
          isChecking={isChecking}
          onCheckAgain={checkAgain}
        />
      )}
      {answer === undefined && problem === undefined && (
        <div aria-label={translate('loading')} className={classes['loading']} role="status">
          <Skeleton width="38%" />
        </div>
      )}
      {answer !== undefined && failureCode === null && <ConnectionDetails connection={answer} />}
    </section>
  );
};
