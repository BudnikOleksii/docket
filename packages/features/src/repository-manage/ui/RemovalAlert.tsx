import type { FC } from 'react';

import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import { Alert, ALERT_TONE } from '@docket/ui/src/alert/Alert';

import type { Removal } from './use-removal';

import classes from './RepositoryManage.module.scss';
import { RepositoryText } from './RepositoryText';

export interface RemovalAlertProps {
  repository: Removal['repository'];
  failure: NonNullable<Removal['failure']>;
}

/** Why the repository is still in the list. */
export const RemovalAlert: FC<RemovalAlertProps> = ({ repository, failure }) => {
  const translate = useTranslations(`${I18N_NAMESPACE.repositoryManage}.removal`);
  const name = <RepositoryText repository={repository} />;

  return (
    <Alert tone={ALERT_TONE.Error}>
      <span className={classes['reason']}>
        {translate.rich(failure, { repository: () => name })}
      </span>
    </Alert>
  );
};
