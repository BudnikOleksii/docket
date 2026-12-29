import type { FC } from 'react';

import { createFileRoute } from '@tanstack/react-router';
import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import { getShownAddress } from '@docket/surfaces/src/item/ui/get-shown-address';
import { ItemScreen } from '@docket/surfaces/src/item/ui/ItemScreen';
import { prepareItemDrafts } from '@docket/surfaces/src/item/ui/prepare-item-drafts';

import type { Decision } from '../navigation/last-decision';

import { ItemLink } from '../navigation/ItemLink';
import { setLastDecision } from '../navigation/last-decision';
import { prepareHistoryState } from '../navigation/queue-place';
import { QueueLink } from '../navigation/QueueLink';
import { SettingsLink } from '../navigation/SettingsLink';

/** Kept for as long as the tab is open, so that no typed text is lost on the way to the queue. */
const drafts = prepareItemDrafts();

const ItemPage: FC = () => {
  const translate = useTranslations(I18N_NAMESPACE.itemPage);
  const { backendApi } = Route.useRouteContext();
  const { owner, repo, number } = Route.useParams();
  const navigate = Route.useNavigate();

  const handleDecided = (decision: Decision): void => {
    setLastDecision(decision);
    void navigate({ to: '/', state: prepareHistoryState });
  };

  return (
    <>
      <title>{translate('documentTitle', getShownAddress({ repo, number }))}</title>
      <ItemScreen
        ItemLink={ItemLink}
        QueueLink={QueueLink}
        SettingsLink={SettingsLink}
        backendApi={backendApi}
        drafts={drafts}
        number={number}
        owner={owner}
        repo={repo}
        onAnswered={handleDecided}
        onApproved={handleDecided}
      />
    </>
  );
};

export const Route = createFileRoute('/$owner/$repo/$number')({ component: ItemPage });
