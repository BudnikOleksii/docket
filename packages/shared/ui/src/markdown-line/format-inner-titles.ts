import type { Token } from 'marked';

import { formatTitle } from './format-title';

const EMPTY_TEXT = '';

/** The titles in the words of a link, for a link that shows its address instead of these words. */
export const formatInnerTitles = (tokenList: readonly Token[]): string =>
  tokenList
    .map((token) => {
      const innerTitles = 'tokens' in token ? formatInnerTitles(token.tokens ?? []) : EMPTY_TEXT;

      return 'title' in token ? `${innerTitles}${formatTitle(token.title)}` : innerTitles;
    })
    .join(EMPTY_TEXT);
