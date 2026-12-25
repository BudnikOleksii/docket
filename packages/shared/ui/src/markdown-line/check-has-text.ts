import type { Token } from 'marked';

const EMPTY_TEXT = '';

/** Whether something would be seen of the tokens. An image counts with its description. */
export const checkHasText = (tokenList: readonly Token[]): boolean =>
  tokenList.some((token) => {
    if ('tokens' in token && token.tokens !== undefined) {
      return checkHasText(token.tokens);
    }

    const text: string = 'text' in token ? token.text : token.raw;

    return text.trim() !== EMPTY_TEXT;
  });
