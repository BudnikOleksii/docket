import type { Token } from 'marked';
import type { FC, PropsWithChildren } from 'react';

import { checkHasText } from './check-has-text';
import { getWebAddress } from './get-web-address';

export type MarkdownLinkProps = PropsWithChildren<{
  address: string;
  /** What stands in the line when the address is refused. */
  raw: string;
  tokenList: readonly Token[];
  /** There is no link in a link. */
  isInLink: boolean;
}>;

export const MarkdownLink: FC<MarkdownLinkProps> = ({
  address,
  raw,
  tokenList,
  isInLink,
  children,
}) => {
  if (isInLink) {
    return children;
  }

  const webAddress = getWebAddress(address);

  return webAddress === undefined ? (
    raw
  ) : (
    <a href={webAddress}>{checkHasText(tokenList) ? children : webAddress}</a>
  );
};
