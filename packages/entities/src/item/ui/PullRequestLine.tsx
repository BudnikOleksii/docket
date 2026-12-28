import type { FC, PropsWithChildren, ReactNode } from 'react';

import type { QueuePullRequestDto } from '@docket/core/src/api-contract/types.gen';
import { Typography } from '@docket/ui/src/typography/Typography';

import { getPullRequestName } from '../lib/get-pull-request-name';
import classes from './PullRequestLine.module.scss';

export type PullRequestLineProps = PropsWithChildren<{
  pullRequest: Pick<QueuePullRequestDto, 'number' | 'repository'>;
  isRepositoryShown: boolean;
  /** At the end of the first line. */
  aside?: ReactNode;
  /** Below everything else. */
  message?: ReactNode;
}>;

export const PullRequestLine: FC<PullRequestLineProps> = ({
  pullRequest,
  isRepositoryShown,
  aside,
  message,
  children,
}) => (
  <div className={isRepositoryShown ? classes['stacked'] : classes['line']}>
    <Typography as="span" className={classes['number']} variant="code">
      {getPullRequestName(pullRequest, isRepositoryShown)}
    </Typography>
    <div className={classes['content']}>{children}</div>
    {Boolean(aside) && <div className={classes['aside']}>{aside}</div>}
    {Boolean(message) && <div className={classes['message']}>{message}</div>}
  </div>
);
