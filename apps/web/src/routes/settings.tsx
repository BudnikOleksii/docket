import type { FC } from 'react';

import { createFileRoute } from '@tanstack/react-router';
import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import { SettingsScreen } from '@docket/surfaces/src/settings/ui/SettingsScreen';

import { QueueLink } from '../navigation/QueueLink';
import { SettingsLink } from '../navigation/SettingsLink';

const SettingsPage: FC = () => {
  const translate = useTranslations(I18N_NAMESPACE.settings);
  const { backendApi } = Route.useRouteContext();

  return (
    <>
      <title>{translate('documentTitle')}</title>
      <SettingsScreen backendApi={backendApi} QueueLink={QueueLink} SettingsLink={SettingsLink} />
    </>
  );
};

export const Route = createFileRoute('/settings')({ component: SettingsPage });
