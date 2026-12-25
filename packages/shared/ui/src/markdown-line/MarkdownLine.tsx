import type { FC } from 'react';

import { Lexer } from 'marked';

import classes from './MarkdownLine.module.scss';
import { MarkdownTokens } from './MarkdownTokens';

export interface MarkdownLineProps {
  text: string;
}

/** The content of one line of Markdown. The element around it and its language belong to the caller. */
export const MarkdownLine: FC<MarkdownLineProps> = ({ text }) => (
  <span className={classes['line']}>
    <MarkdownTokens tokenList={Lexer.lexInline(text)} />
  </span>
);
