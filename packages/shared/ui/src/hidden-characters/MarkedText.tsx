import type { FC } from 'react';

import { Fragment } from 'react';

import { splitAtHiddenCharacters, splitTextAtHiddenCharacters } from './hidden-characters';
import classes from './MarkedText.module.scss';

export interface MarkedTextProps {
  text: string;
  /** For a diff, where a line break and a part of an emoji have a mark too. */
  isEveryCharacterMarked?: boolean;
}

/**
 * A text from GitHub with a mark in the place of each hidden character. The mark is not isolated:
 * its Latin letter keeps the words around it in their stored order.
 */
export const MarkedText: FC<MarkedTextProps> = ({ text, isEveryCharacterMarked = false }) =>
  (isEveryCharacterMarked ? splitAtHiddenCharacters : splitTextAtHiddenCharacters)(text).map(
    (part) =>
      part.isHidden ? (
        <span key={part.start} className={classes['mark']}>
          {part.text}
        </span>
      ) : (
        <Fragment key={part.start}>{part.text}</Fragment>
      ),
  );
