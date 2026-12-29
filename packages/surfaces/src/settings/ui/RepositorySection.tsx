import type { FC } from 'react';

import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import type { CheckedRepositoryDto } from '@docket/core/src/api-contract/types.gen';
import { Typography } from '@docket/ui/src/typography/Typography';

import { RepositoryEntry } from './RepositoryEntry';
import classes from './RepositorySection.module.scss';

export interface RepositorySectionProps {
  repositoryList: readonly CheckedRepositoryDto[];
  now: Date;
}

const EMPTY_LENGTH = 0;

export const RepositorySection: FC<RepositorySectionProps> = ({ repositoryList, now }) => {
  const translate = useTranslations(`${I18N_NAMESPACE.settings}.repositories`);

  return (
    <section className={classes['section']}>
      <Typography variant="section">{translate('title')}</Typography>
      {repositoryList.length === EMPTY_LENGTH ? (
        <Typography className={classes['empty']} variant="text">
          {translate('empty')}
        </Typography>
      ) : (
        <ul className={classes['list']}>
          {repositoryList.map((repository) => (
            <RepositoryEntry
              key={`${repository.owner}/${repository.name}`}
              now={now}
              repository={repository}
            />
          ))}
        </ul>
      )}
    </section>
  );
};
