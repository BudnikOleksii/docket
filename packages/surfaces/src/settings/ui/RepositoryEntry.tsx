import type { FC } from 'react';

import { useId } from 'react';
import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import type { CheckedRepositoryDto } from '@docket/core/src/api-contract/types.gen';
import type { BackendApi } from '@docket/core/src/ports/backend-api';
import { GithubNames } from '@docket/entities/src/item/ui/GithubNames';
import { RepositoryFailure } from '@docket/entities/src/item/ui/RepositoryFailure';
import { useAgeText } from '@docket/entities/src/item/ui/use-age-text';
import { RemovalAlert } from '@docket/features/src/repository-manage/ui/RemovalAlert';
import { RemovalControl } from '@docket/features/src/repository-manage/ui/RemovalControl';
import { useRemoval } from '@docket/features/src/repository-manage/ui/use-removal';
import { Typography } from '@docket/ui/src/typography/Typography';

import classes from './RepositoryEntry.module.scss';

export interface RepositoryEntryProps {
  repository: CheckedRepositoryDto;
  now: Date;
  /** Not with recorded data. */
  canBeRemoved: boolean;
  backendApi: Pick<BackendApi, 'removeRepository'>;
}

export const RepositoryEntry: FC<RepositoryEntryProps> = ({
  repository,
  now,
  canBeRemoved,
  backendApi,
}) => {
  const translate = useTranslations(`${I18N_NAMESPACE.settings}.repositories`);
  const { owner, name, readAt, failure } = repository;
  const nameId = useId();
  const removal = useRemoval({ backendApi, repository });
  const age = useAgeText({ readAt: readAt === null ? undefined : new Date(readAt), now });

  return (
    <li className={classes['entry']}>
      <Typography as="span" className={classes['name']} id={nameId} variant="text">
        <GithubNames nameList={[`${owner}/${name}`]} />
      </Typography>
      <div className={classes['side']}>
        <Typography as="span" className={classes['age']} variant="note">
          {age === undefined ? translate('notRead') : translate('read', { age })}
        </Typography>
        {canBeRemoved && <RemovalControl removal={removal} repositoryNameId={nameId} />}
      </div>
      {failure !== null && (
        <div className={classes['failure']}>
          <RepositoryFailure failure={failure} repository={repository} />
        </div>
      )}
      {canBeRemoved && removal.failure !== undefined && (
        <div className={classes['failure']}>
          <RemovalAlert failure={removal.failure} repository={repository} />
        </div>
      )}
    </li>
  );
};
