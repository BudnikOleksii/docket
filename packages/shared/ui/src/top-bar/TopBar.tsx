import type { FC } from 'react';

import { joinClassNames } from '../class-names/join-class-names';
import { Typography } from '../typography/Typography';
import classes from './TopBar.module.scss';

export interface TopBarProps {
  name: string;
  /** What stands at the end of the bar. */
  note?: string | undefined;
  /** As wide as a wide page. */
  isWide?: boolean;
}

export const TopBar: FC<TopBarProps> = ({ name, note, isWide = false }) => (
  <header className={classes['bar']}>
    <div className={joinClassNames(classes['content'], isWide ? classes['wide'] : undefined)}>
      <Typography as="span" variant="cardTitle">
        {name}
      </Typography>
      {note !== undefined && (
        <Typography as="span" className={classes['note']} variant="note">
          {note}
        </Typography>
      )}
    </div>
  </header>
);
