import type { FC } from 'react';

import type { WaitingItemDto } from '@docket/core/src/api-contract/types.gen';
import type { ItemLinkProps } from '@docket/entities/src/item/ui/item-link-props';
import { useWaitingTimeText } from '@docket/entities/src/item/ui/use-waiting-time-text';
import { WaitingCard } from '@docket/entities/src/item/ui/WaitingCard';

import type { FocusedCard } from './use-approval-focus';

import classes from './WaitingList.module.scss';

export interface WaitingListProps {
  waitingList: readonly WaitingItemDto[];
  now: Date;
  isRepositoryShown: boolean;
  ItemLink: FC<ItemLinkProps>;
  focusedCard: FocusedCard;
}

export const WaitingList: FC<WaitingListProps> = ({
  waitingList,
  now,
  isRepositoryShown,
  ItemLink,
  focusedCard,
}) => {
  const getWaitingTimeText = useWaitingTimeText();

  return (
    <ul className={classes['list']}>
      {waitingList.map((item) => (
        <li key={item.url}>
          <WaitingCard
            ItemLink={ItemLink}
            isRepositoryShown={isRepositoryShown}
            item={item}
            titleRef={item.url === focusedCard.url ? focusedCard.ref : undefined}
            waitingTime={getWaitingTimeText({ since: new Date(item.waitingSince), now })}
          />
        </li>
      ))}
    </ul>
  );
};
