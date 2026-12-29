import type { FC } from 'react';

import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import type { LocaleCode } from '@docket/config/src/i18n/locales';
import { LOCALE_CODE_LIST } from '@docket/config/src/i18n/locales';
import type { Theme } from '@docket/config/src/theme/theme';
import { THEME_LIST } from '@docket/config/src/theme/theme';
import { RadioGroup } from '@docket/ui/src/radio-group/RadioGroup';

import classes from './PreferenceGroups.module.scss';

export interface PreferenceGroupsProps {
  theme: Theme;
  /** The language of the page, chosen or not. */
  locale: LocaleCode;
  onThemeChange: (theme: Theme) => void;
  onLocaleChange: (locale: LocaleCode) => void;
}

export const PreferenceGroups: FC<PreferenceGroupsProps> = ({
  theme,
  locale,
  onThemeChange,
  onLocaleChange,
}) => {
  const translate = useTranslations(I18N_NAMESPACE.settings);

  return (
    <div className={classes['groups']}>
      <RadioGroup
        optionList={THEME_LIST.map((value) => ({ value, label: translate(`theme.${value}`) }))}
        title={translate('theme.title')}
        value={theme}
        onChange={onThemeChange}
      />
      <RadioGroup
        optionList={LOCALE_CODE_LIST.map((value) => ({
          value,
          label: translate(`language.${value}`),
          lang: value,
        }))}
        title={translate('language.title')}
        value={locale}
        onChange={onLocaleChange}
      />
    </div>
  );
};
