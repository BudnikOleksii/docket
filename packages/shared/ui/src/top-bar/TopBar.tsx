import type { FC, PropsWithChildren } from 'react';

import { joinClassNames } from '../class-names/join-class-names';
import { Typography } from '../typography/Typography';
import classes from './TopBar.module.scss';

export type TopBarLinkProps = PropsWithChildren<{
  className?: string | undefined;
  'aria-current'?: 'page' | 'true' | undefined;
}>;

export interface TopBarLink {
  label: string;
  /** Knows where it leads; the bar gives it its look. */
  Link: FC<TopBarLinkProps>;
  /** Marks the link: `page` when it leads to the open page, `true` when that page belongs to it. */
  current?: TopBarLinkProps['aria-current'];
}

export interface TopBarProps {
  name: string;
  linkList?: readonly TopBarLink[];
  /** What stands at the end of the bar. */
  note?: string | undefined;
  /** As wide as a wide page. */
  isWide?: boolean;
}

export const TopBar: FC<TopBarProps> = ({ name, linkList, note, isWide = false }) => (
  <header className={classes['bar']}>
    <div className={joinClassNames(classes['content'], isWide ? classes['wide'] : undefined)}>
      <Typography as="span" className={classes['name']} variant="cardTitle">
        {name}
      </Typography>
      {linkList !== undefined && (
        <nav className={classes['navigation']}>
          {linkList.map(({ label, Link, current }) => (
            <Link key={label} aria-current={current} className={classes['link']}>
              {label}
            </Link>
          ))}
        </nav>
      )}
      {note !== undefined && (
        <Typography as="span" className={classes['note']} variant="note">
          {note}
        </Typography>
      )}
    </div>
  </header>
);
