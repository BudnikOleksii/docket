import type { FC } from 'react';

import classes from './Skeleton.module.scss';

export interface SkeletonProps {
  width: string;
}

export const Skeleton: FC<SkeletonProps> = ({ width }) => (
  <span aria-hidden className={classes['skeleton']} style={{ width }} />
);
