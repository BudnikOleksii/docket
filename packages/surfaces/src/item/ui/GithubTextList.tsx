import type { FC, ReactNode } from 'react';

import { GITHUB_LANGUAGE } from '@docket/entities/src/item/ui/github-language';

import classes from './GithubTextList.module.scss';

export interface GithubTextListProps {
  itemList: readonly { id: string; content: ReactNode }[];
}

/** Texts from GitHub with a line between them. */
export const GithubTextList: FC<GithubTextListProps> = ({ itemList }) => (
  <ul className={classes['list']}>
    {itemList.map(({ id, content }) => (
      <li key={id} lang={GITHUB_LANGUAGE}>
        {content}
      </li>
    ))}
  </ul>
);
