import type { FC } from 'react';

import { Lexer } from 'marked';

import { joinClassNames } from '../class-names/join-class-names';
import { checkHasHiddenCharacter } from '../hidden-characters/hidden-characters';
import { MarkedText } from '../hidden-characters/MarkedText';
import classes from './MarkdownLine.module.scss';
import { MarkdownTokens } from './MarkdownTokens';

export interface MarkdownLineProps {
  text: string;
  /** For a line inside a link, which may hold no other one. */
  isWithoutLinks?: boolean;
}

/**
 * The content of one line of Markdown, or the line as it is written when it hides a character.
 * The element around it and its language belong to the caller.
 */
export const MarkdownLine: FC<MarkdownLineProps> = ({ text, isWithoutLinks = false }) =>
  checkHasHiddenCharacter(text) ? (
    <span className={joinClassNames(classes['line'], classes['raw'])}>
      <MarkedText text={text} />
    </span>
  ) : (
    <span className={classes['line']}>
      <MarkdownTokens isWithoutLinks={isWithoutLinks} tokenList={Lexer.lexInline(text)} />
    </span>
  );
