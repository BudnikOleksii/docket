import type { FC } from 'react';

import { createFileRoute } from '@tanstack/react-router';
import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import { QueueScreen } from '@docket/surfaces/src/queue/ui/QueueScreen';

const HomePage: FC = () => {
  const translate = useTranslations(I18N_NAMESPACE.homePage);
  const { backendApi } = Route.useRouteContext();

  return (
    <>
      <title>{translate('documentTitle')}</title>
      <QueueScreen backendApi={backendApi} />
    </>
  );
};

export const Route = createFileRoute('/')({ component: HomePage });
