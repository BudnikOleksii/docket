import type { Token } from 'marked';
import type { FC, ReactNode } from 'react';

import { Fragment } from 'react';

import { MarkedText } from '../hidden-characters/MarkedText';
import { getTokenOffsets } from './get-token-offsets';
import { MarkdownLink } from './MarkdownLink';

export interface MarkdownTokensProps {
  tokenList: readonly Token[] | undefined;
  isInLink?: boolean;
  isWithoutLinks?: boolean;
}

const NO_TOKENS: readonly Token[] = [];

export const MarkdownTokens: FC<MarkdownTokensProps> = ({
  tokenList = NO_TOKENS,
  isInLink = false,
  isWithoutLinks = false,
}) => {
  const offsetList = getTokenOffsets(tokenList);

  const renderToken = (token: Token): ReactNode => {
    switch (token.type) {
      case 'strong': {
        return (
          <strong>
            <MarkdownTokens
              isInLink={isInLink}
              isWithoutLinks={isWithoutLinks}
              tokenList={token.tokens}
            />
          </strong>
        );
      }
      case 'em': {
        return (
          <em>
            <MarkdownTokens
              isInLink={isInLink}
              isWithoutLinks={isWithoutLinks}
              tokenList={token.tokens}
            />
          </em>
        );
      }
      case 'codespan': {
        return <code>{token.text}</code>;
      }
      case 'br': {
        return <br />;
      }
      case 'escape': {
        return token.text;
      }
      // `marked` decodes a character reference here, and here ends an emoji that it splits.
      case 'text': {
        return <MarkedText text={token.text} />;
      }
      case 'link':
      case 'image': {
        return (
          <MarkdownLink
            address={token.href}
            isInLink={isInLink}
            isWithoutLinks={isWithoutLinks}
            raw={token.raw}
            title={token.title}
            tokenList={token.tokens ?? NO_TOKENS}
          >
            {token.type === 'image' ? (
              token.text
            ) : (
              <MarkdownTokens isInLink tokenList={token.tokens} />
            )}
          </MarkdownLink>
        );
      }
      default: {
        return token.raw;
      }
    }
  };

  return tokenList.map((token, index) => (
    <Fragment key={offsetList[index]}>{renderToken(token)}</Fragment>
  ));
};
