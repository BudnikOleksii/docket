import type { FC } from 'react';

import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import { Typography } from '@docket/ui/src/typography/Typography';

import classes from './TopBar.module.scss';

export interface TopBarProps {
  age: string | undefined;
}

const PRODUCT_NAME = 'Docket';

export const TopBar: FC<TopBarProps> = ({ age }) => {
  const translate = useTranslations(`${I18N_NAMESPACE.queue}.age`);

  return (
    <header className={classes['bar']}>
      <div className={classes['content']}>
        <Typography as="span" variant="cardTitle">
          {PRODUCT_NAME}
        </Typography>
        {age !== undefined && (
          <Typography as="span" className={classes['age']} variant="note">
            {translate('updated', { age })}
          </Typography>
        )}
      </div>
    </header>
  );
};
