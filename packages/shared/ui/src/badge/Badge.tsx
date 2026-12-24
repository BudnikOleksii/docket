import type { FC } from 'react';

import type { ObjectValuesUnion } from '@docket/core/src/primitives/utility-types/object-values-union';

import { joinClassNames } from '../class-names/join-class-names';
import classes from './Badge.module.scss';

export const BADGE_TONE = {
  Neutral: 'neutral',
  Waiting: 'waiting',
  Good: 'good',
  Bad: 'bad',
} as const;

export type BadgeTone = ObjectValuesUnion<typeof BADGE_TONE>;

export type BadgeProps = { children: string } & (
  | { tone: BadgeTone; variant?: never }
  | { tone?: never; variant: 'claim' }
);

export const Badge: FC<BadgeProps> = ({ children, tone, variant }) => (
  <span className={joinClassNames(classes['badge'], classes[tone ?? variant])}>{children}</span>
);
