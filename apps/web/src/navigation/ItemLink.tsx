import { Link } from '@tanstack/react-router';

import type { QueueScreenProps } from '@docket/surfaces/src/queue/ui/QueueScreen';

export const ItemLink: QueueScreenProps['ItemLink'] = ({
  repository: { owner, name },
  number,
  className,
  children,
}) => (
  <Link
    className={className}
    params={{ owner, repo: name, number: `${number}` }}
    to="/$owner/$repo/$number"
  >
    {children}
  </Link>
);
