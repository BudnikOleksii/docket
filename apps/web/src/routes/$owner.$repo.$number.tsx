import type { FC } from 'react';

import { createFileRoute } from '@tanstack/react-router';
import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import { getShownAddress } from '@docket/surfaces/src/item/ui/get-shown-address';
import type { ItemScreenProps } from '@docket/surfaces/src/item/ui/ItemScreen';
import { ItemScreen } from '@docket/surfaces/src/item/ui/ItemScreen';

import { ItemLink } from '../navigation/ItemLink';
import { setLastApproval } from '../navigation/last-approval';
import { prepareHistoryState } from '../navigation/queue-place';
import { QueueLink } from '../navigation/QueueLink';

const ItemPage: FC = () => {
  const translate = useTranslations(I18N_NAMESPACE.itemPage);
  const { backendApi } = Route.useRouteContext();
  const { owner, repo, number } = Route.useParams();
  const navigate = Route.useNavigate();

  const handleApproved: ItemScreenProps['onApproved'] = (approval) => {
    setLastApproval(approval);
    void navigate({ to: '/', state: prepareHistoryState });
  };

  return (
    <>
      <title>{translate('documentTitle', getShownAddress({ repo, number }))}</title>
      <ItemScreen
        ItemLink={ItemLink}
        QueueLink={QueueLink}
        backendApi={backendApi}
        number={number}
        owner={owner}
        repo={repo}
        onApproved={handleApproved}
      />
    </>
  );
};

export const Route = createFileRoute('/$owner/$repo/$number')({ component: ItemPage });
