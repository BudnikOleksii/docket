import type { FC } from 'react';

import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import type { CheckedRepositoryDto } from '@docket/core/src/api-contract/types.gen';
import { GithubNames } from '@docket/entities/src/item/ui/GithubNames';
import { RepositoryFailure } from '@docket/entities/src/item/ui/RepositoryFailure';
import { useAgeText } from '@docket/entities/src/item/ui/use-age-text';
import { Typography } from '@docket/ui/src/typography/Typography';

import classes from './RepositoryEntry.module.scss';

export interface RepositoryEntryProps {
  repository: CheckedRepositoryDto;
  now: Date;
}

export const RepositoryEntry: FC<RepositoryEntryProps> = ({ repository, now }) => {
  const translate = useTranslations(`${I18N_NAMESPACE.settings}.repositories`);
  const { owner, name, readAt, failure } = repository;
  const age = useAgeText({ readAt: readAt === null ? undefined : new Date(readAt), now });

  return (
    <li className={classes['entry']}>
      <Typography as="span" className={classes['name']} variant="text">
        <GithubNames nameList={[`${owner}/${name}`]} />
      </Typography>
      <Typography as="span" className={classes['age']} variant="note">
        {age === undefined ? translate('notRead') : translate('read', { age })}
      </Typography>
      {failure !== null && (
        <div className={classes['failure']}>
          <RepositoryFailure failure={failure} repository={repository} />
        </div>
      )}
    </li>
  );
};
