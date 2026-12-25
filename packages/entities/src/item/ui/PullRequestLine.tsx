import type { FC, PropsWithChildren } from 'react';

import type { QueuePullRequestDto } from '@docket/core/src/api-contract/types.gen';
import { Typography } from '@docket/ui/src/typography/Typography';

import classes from './PullRequestLine.module.scss';

export type PullRequestLineProps = PropsWithChildren<{
  pullRequest: Pick<QueuePullRequestDto, 'number' | 'repository'>;
  isRepositoryShown: boolean;
}>;

export const PullRequestLine: FC<PullRequestLineProps> = ({
  pullRequest: { number, repository },
  isRepositoryShown,
  children,
}) => (
  <div className={isRepositoryShown ? classes['stacked'] : classes['line']}>
    <Typography as="span" className={classes['number']} variant="code">
      {isRepositoryShown ? `${repository.name} #${number}` : `#${number}`}
    </Typography>
    <div className={classes['content']}>{children}</div>
  </div>
);
