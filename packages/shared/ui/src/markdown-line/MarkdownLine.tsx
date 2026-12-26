import type { FC } from 'react';

import { Lexer } from 'marked';

import classes from './MarkdownLine.module.scss';
import { MarkdownTokens } from './MarkdownTokens';

export interface MarkdownLineProps {
  text: string;
  /** For a line inside a link, which may hold no other one. */
  isWithoutLinks?: boolean;
}

/** The content of one line of Markdown. The element around it and its language belong to the caller. */
export const MarkdownLine: FC<MarkdownLineProps> = ({ text, isWithoutLinks = false }) => (
  <span className={classes['line']}>
    <MarkdownTokens isWithoutLinks={isWithoutLinks} tokenList={Lexer.lexInline(text)} />
  </span>
);
