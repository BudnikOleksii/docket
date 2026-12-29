import type { FC } from 'react';

import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import type { ScreenLinks } from '@docket/entities/src/item/ui/AgeBar';
import { BUTTON_VARIANT, getButtonClassName } from '@docket/ui/src/button/Button';
import { Typography } from '@docket/ui/src/typography/Typography';

import classes from './NoRepository.module.scss';

export type NoRepositoryProps = Pick<ScreenLinks, 'SettingsLink'>;

/** What stands under the heading for as long as Docket reads nothing. */
export const NoRepository: FC<NoRepositoryProps> = ({ SettingsLink }) => {
  const translate = useTranslations(`${I18N_NAMESPACE.queue}.noRepository`);

  return (
    <>
      <Typography className={classes['text']} variant="text">
        {translate('text')}
      </Typography>
      <SettingsLink className={getButtonClassName(BUTTON_VARIANT.Primary)}>
        {translate('add')}
      </SettingsLink>
    </>
  );
};
