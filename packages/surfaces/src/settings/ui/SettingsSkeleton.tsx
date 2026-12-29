import type { FC } from 'react';

import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import { Skeleton } from '@docket/ui/src/skeleton/Skeleton';

import classes from './SettingsSkeleton.module.scss';

const ROW_KEY_LIST = ['first', 'second'];

export const SettingsSkeleton: FC = () => {
  const translate = useTranslations(I18N_NAMESPACE.settings);

  return (
    <div aria-label={translate('loading')} className={classes['skeleton']} role="status">
      <Skeleton width="25%" />
      {ROW_KEY_LIST.map((key) => (
        <div key={key} className={classes['row']}>
          <Skeleton width="62%" />
        </div>
      ))}
    </div>
  );
};
