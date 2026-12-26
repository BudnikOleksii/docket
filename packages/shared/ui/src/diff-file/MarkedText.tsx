import type { FC } from 'react';

import { Fragment } from 'react';

import { splitAtHiddenCharacters } from './hidden-characters';
import classes from './MarkedText.module.scss';

export interface MarkedTextProps {
  text: string;
}

/**
 * A text of a file with a mark in the place of each hidden character. The mark is not isolated:
 * its Latin letter keeps the words around it in their stored order.
 */
export const MarkedText: FC<MarkedTextProps> = ({ text }) =>
  splitAtHiddenCharacters(text).map((part) =>
    part.isHidden ? (
      <span key={part.start} className={classes['mark']}>
        {part.text}
      </span>
    ) : (
      <Fragment key={part.start}>{part.text}</Fragment>
    ),
  );
