import type { FC } from 'react';

import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import { formatHiddenCharacters } from '@docket/ui/src/hidden-characters/hidden-characters';
import { Skeleton } from '@docket/ui/src/skeleton/Skeleton';

import classes from './ItemSkeleton.module.scss';

export interface ItemSkeletonProps {
  number: string;
}

export const ItemSkeleton: FC<ItemSkeletonProps> = ({ number }) => {
  const translate = useTranslations(I18N_NAMESPACE.itemPage);

  return (
    <div
      aria-label={translate('loading', { number: formatHiddenCharacters(number) })}
      className={classes['skeleton']}
      role="status"
    >
      <Skeleton width="62%" />
      <Skeleton width="40%" />
      <Skeleton width="25%" />
      <Skeleton width="84%" />
      <Skeleton width="84%" />
    </div>
  );
};
