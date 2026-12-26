import type { Token } from 'marked';

const EMPTY_TEXT = '';

/** White space and a heading without a text show nothing. */
export const checkIsShown = (token: Token): boolean =>
  (token.type === 'heading' ? token.text : token.raw).trim() !== EMPTY_TEXT;
