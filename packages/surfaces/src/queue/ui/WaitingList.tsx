import type { FC } from 'react';

import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import type { WaitingItemDto } from '@docket/core/src/api-contract/types.gen';
import { WaitingCard } from '@docket/entities/src/item/ui/WaitingCard';

import { getWaitingTime } from '../lib/get-waiting-time';
import classes from './WaitingList.module.scss';

export interface WaitingListProps {
  waitingList: readonly WaitingItemDto[];
  now: Date;
  isRepositoryShown: boolean;
}

export const WaitingList: FC<WaitingListProps> = ({ waitingList, now, isRepositoryShown }) => {
  const translate = useTranslations(`${I18N_NAMESPACE.queue}.waiting.time`);

  return (
    <ul className={classes['list']}>
      {waitingList.map((item) => {
        const { unit, ...values } = getWaitingTime({ since: new Date(item.waitingSince), now });

        return (
          <li key={item.url}>
            <WaitingCard
              isRepositoryShown={isRepositoryShown}
              item={item}
              waitingTime={translate(unit, values)}
            />
          </li>
        );
      })}
    </ul>
  );
};
