import { Link } from '@tanstack/react-router';

import type { ItemScreenProps } from '@docket/surfaces/src/item/ui/ItemScreen';

export const QueueLink: ItemScreenProps['QueueLink'] = ({ className, children }) => (
  <Link className={className} to="/">
    {children}
  </Link>
);
