import type { FC, PropsWithChildren } from 'react';

import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import type { BackendApi } from '@docket/core/src/ports/backend-api';
import { AgeBar } from '@docket/entities/src/item/ui/AgeBar';
import { ApiFailure } from '@docket/entities/src/item/ui/ApiFailure';
import type { ItemLinkProps } from '@docket/entities/src/item/ui/item-link-props';
import { RepositoryFailure } from '@docket/entities/src/item/ui/RepositoryFailure';
import { useAgeText } from '@docket/entities/src/item/ui/use-age-text';

import { ItemContent } from './ItemContent';
import classes from './ItemScreen.module.scss';
import { useItem } from './use-item';

export type QueueLinkProps = PropsWithChildren<{ className?: string | undefined }>;

export interface ItemScreenProps {
  backendApi: Pick<BackendApi, 'fetchItem'>;
  owner: string;
  repo: string;
  number: string;
  QueueLink: FC<QueueLinkProps>;
  ItemLink: FC<ItemLinkProps>;
}

export const ItemScreen: FC<ItemScreenProps> = ({
  backendApi,
  owner,
  repo,
  number,
  QueueLink,
  ItemLink,
}) => {
  const translate = useTranslations(I18N_NAMESPACE.itemPage);
  const { answer, repository, readAt, isError, now, tryAgain } = useItem({
    backendApi,
    owner,
    repo,
    number,
  });
  const age = useAgeText({ readAt, now });
  const failure = repository?.failure ?? null;

  return (
    <>
      <AgeBar isWide age={age} />
      <main className={classes['page']}>
        <QueueLink className={classes['back']}>{translate('back')}</QueueLink>
        <div className={classes['notes']}>
          {isError && (
            <ApiFailure hasOlderData={answer !== undefined} readAt={readAt} onTryAgain={tryAgain} />
          )}
          {repository !== null && failure !== null && (
            <RepositoryFailure failure={failure} repository={repository} />
          )}
        </div>
        <ItemContent
          ItemLink={ItemLink}
          answer={answer}
          isError={isError}
          name={repo}
          now={now}
          number={number}
        />
      </main>
    </>
  );
};
