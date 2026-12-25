import type { FC } from 'react';

import type { WaitingItemDto } from '@docket/core/src/api-contract/types.gen';
import type { ItemLinkProps } from '@docket/entities/src/item/ui/item-link-props';
import { useWaitingTimeText } from '@docket/entities/src/item/ui/use-waiting-time-text';
import { WaitingCard } from '@docket/entities/src/item/ui/WaitingCard';

import classes from './WaitingList.module.scss';

export interface WaitingListProps {
  waitingList: readonly WaitingItemDto[];
  now: Date;
  isRepositoryShown: boolean;
  ItemLink: FC<ItemLinkProps>;
}

export const WaitingList: FC<WaitingListProps> = ({
  waitingList,
  now,
  isRepositoryShown,
  ItemLink,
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
            waitingTime={getWaitingTimeText({ since: new Date(item.waitingSince), now })}
          />
        </li>
      ))}
    </ul>
  );
};
