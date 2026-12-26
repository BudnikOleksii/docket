import type { FC } from 'react';

import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import type { ItemNotKnownDto } from '@docket/core/src/api-contract/types.gen';
import { MarkedText } from '@docket/ui/src/hidden-characters/MarkedText';
import { Typography } from '@docket/ui/src/typography/Typography';

export interface ItemNotKnownProps {
  name: string;
  number: string;
  repository: ItemNotKnownDto['repository'];
}

export const ItemNotKnown: FC<ItemNotKnownProps> = ({ name, number, repository }) => {
  const translate = useTranslations(I18N_NAMESPACE.itemPage);
  const repositoryName = repository?.name ?? name;
  const isNotReadYet = repository?.readAt === null && repository.failure === null;

  return (
    <>
      <Typography variant="title">
        <MarkedText text={translate('notKnown', { repository: repositoryName, number })} />
      </Typography>
      {isNotReadYet && (
        <Typography variant="text">
          <MarkedText text={translate('notRead', { repository: repositoryName })} />
        </Typography>
      )}
    </>
  );
};
