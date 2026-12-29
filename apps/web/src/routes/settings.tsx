import type { FC } from 'react';

import { createFileRoute } from '@tanstack/react-router';
import { useTranslations } from 'use-intl';

import { usePreferences } from '@docket/app-shell/src/use-preferences';
import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import { SettingsScreen } from '@docket/surfaces/src/settings/ui/SettingsScreen';

import { QueueLink } from '../navigation/QueueLink';
import { SettingsLink } from '../navigation/SettingsLink';

const SettingsPage: FC = () => {
  const translate = useTranslations(I18N_NAMESPACE.settings);
  const { backendApi, preferenceState } = Route.useRouteContext();
  const { changeTheme: handleThemeChange, changeLocale: handleLocaleChange } = preferenceState;
  const { theme, locale } = usePreferences(preferenceState);

  return (
    <>
      <title>{translate('documentTitle')}</title>
      <SettingsScreen
        QueueLink={QueueLink}
        SettingsLink={SettingsLink}
        backendApi={backendApi}
        locale={locale}
        theme={theme}
        onLocaleChange={handleLocaleChange}
        onThemeChange={handleThemeChange}
      />
    </>
  );
};

export const Route = createFileRoute('/settings')({ component: SettingsPage });
