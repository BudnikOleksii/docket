import type { FC } from 'react';

import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import { Skeleton } from '@docket/ui/src/skeleton/Skeleton';

import classes from './QueueSkeleton.module.scss';

const ROW_KEY_LIST = ['first', 'second', 'third', 'fourth'];

export const QueueSkeleton: FC = () => {
  const translate = useTranslations(I18N_NAMESPACE.queue);

  return (
    <div aria-label={translate('loading')} className={classes['skeleton']} role="status">
      <div className={classes['row']}>
        <Skeleton width="25%" />
      </div>
      {ROW_KEY_LIST.map((key) => (
        <div key={key} className={classes['row']}>
          <Skeleton width="62%" />
          <Skeleton width="84%" />
        </div>
      ))}
    </div>
  );
};
