import { Link } from '@tanstack/react-router';

import type { ItemScreenProps } from '@docket/surfaces/src/item/ui/ItemScreen';

import { prepareHistoryState } from './queue-place';

export const QueueLink: ItemScreenProps['QueueLink'] = ({ className, children }) => (
  <Link className={className} state={prepareHistoryState} to="/">
    {children}
  </Link>
);
