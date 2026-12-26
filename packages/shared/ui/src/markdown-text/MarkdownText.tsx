import type { FC } from 'react';

import { Lexer } from 'marked';

import type { HeadingLevel } from './heading-list';

import { checkHasHiddenCharacter } from '../hidden-characters/hidden-characters';
import { MarkedText } from '../hidden-characters/MarkedText';
import { checkIsShown } from './check-is-shown';
import { getLevelByHeading } from './get-level-by-heading';
import { MarkdownBlocks } from './MarkdownBlocks';
import classes from './MarkdownText.module.scss';

const LEXER_OPTIONS = { gfm: true, breaks: true } as const;

export interface MarkdownTextProps {
  text: string;
  /** The level of the highest heading of the text. */
  startHeadingLevel: HeadingLevel;
}

/**
 * A whole Markdown text from GitHub, or the text as it is written when it hides a character.
 * The element around it and its language belong to the caller.
 */
export const MarkdownText: FC<MarkdownTextProps> = ({ text, startHeadingLevel }) => {
  if (checkHasHiddenCharacter(text)) {
    return (
      <div className={classes['text']}>
        <p className={classes['raw']}>
          <MarkedText text={text} />
        </p>
      </div>
    );
  }

  const tokenList = Lexer.lex(text, LEXER_OPTIONS);

  return (
    tokenList.some(checkIsShown) && (
      <div className={classes['text']}>
        <MarkdownBlocks
          levelByHeading={getLevelByHeading(tokenList, startHeadingLevel)}
          startHeadingLevel={startHeadingLevel}
          tokenList={tokenList}
        />
      </div>
    )
  );
};
