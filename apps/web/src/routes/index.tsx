import type { FC } from 'react';

import { createFileRoute } from '@tanstack/react-router';
import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import { prepareOpenDays } from '@docket/surfaces/src/queue/lib/open-days';
import { QueueScreen } from '@docket/surfaces/src/queue/ui/QueueScreen';

import { ItemLink } from '../navigation/ItemLink';
import { takeLastDecision } from '../navigation/last-decision';
import { QueueLink } from '../navigation/QueueLink';
import { SettingsLink } from '../navigation/SettingsLink';

/** Kept for as long as the tab is open, because the page goes away when the user opens an item. */
const openDays = prepareOpenDays();

const HomePage: FC = () => {
  const translate = useTranslations(I18N_NAMESPACE.homePage);
  const { backendApi, decision } = Route.useRouteContext();

  return (
    <>
      <title>{translate('documentTitle')}</title>
      <QueueScreen
        ItemLink={ItemLink}
        QueueLink={QueueLink}
        SettingsLink={SettingsLink}
        backendApi={backendApi}
        decision={decision}
        openDays={openDays}
      />
    </>
  );
};

export const Route = createFileRoute('/')({
  // Runs once for each opening of the queue.
  beforeLoad: () => ({ decision: takeLastDecision() }),
  component: HomePage,
});
