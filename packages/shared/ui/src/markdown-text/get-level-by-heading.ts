import type { Token, Tokens } from 'marked';

import type { HeadingLevel } from './heading-list';

import { checkIsShown } from './check-is-shown';
import { getHeadingLevels } from './get-heading-levels';

const checkIsHeading = (token: Token): token is Tokens.Heading => token.type === 'heading';

const checkIsList = (token: Token): token is Tokens.List => token.type === 'list';

const getHeadingList = (tokenList: readonly Token[]): Tokens.Heading[] =>
  tokenList.flatMap((token) => {
    if (checkIsHeading(token)) {
      return checkIsShown(token) ? [token] : [];
    }

    if (checkIsList(token)) {
      return token.items.flatMap(({ tokens }) => getHeadingList(tokens));
    }

    return token.type === 'blockquote' ? getHeadingList(token.tokens ?? []) : [];
  });

/** The levels of the headings that are shown, also those in quotes and lists, in the order of the text. */
export const getLevelByHeading = (
  tokenList: readonly Token[],
  startLevel: HeadingLevel,
): ReadonlyMap<Token, HeadingLevel> => {
  const headingList = getHeadingList(tokenList);
  const levelList = getHeadingLevels(
    headingList.map(({ depth }) => depth),
    startLevel,
  );

  return new Map(headingList.map((heading, index) => [heading, levelList[index] ?? startLevel]));
};
