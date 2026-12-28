import type { Token } from 'marked';
import type { FC, PropsWithChildren } from 'react';

import { checkHasText } from './check-has-text';
import { formatInnerTitles } from './format-inner-titles';
import { formatTitle } from './format-title';
import { getWebAddress } from './get-web-address';

export type MarkdownLinkProps = PropsWithChildren<{
  address: string;
  title: string | null | undefined;
  /** What stands in the line when the address is refused. */
  raw: string;
  tokenList: readonly Token[];
  /** There is no link in a link. */
  isInLink: boolean;
  /** Only the words of the link are shown. */
  isWithoutLinks: boolean;
}>;

export const MarkdownLink: FC<MarkdownLinkProps> = ({
  address,
  title,
  raw,
  tokenList,
  isInLink,
  isWithoutLinks,
  children,
}) => {
  const shownTitle = formatTitle(title);

  if (isInLink) {
    return (
      <>
        {children}
        {shownTitle}
      </>
    );
  }

  const webAddress = getWebAddress(address);

  if (webAddress === undefined) {
    return raw;
  }

  const words = checkHasText(tokenList) ? children : `${webAddress}${formatInnerTitles(tokenList)}`;

  return (
    <>
      {isWithoutLinks ? words : <a href={webAddress}>{words}</a>}
      {shownTitle}
    </>
  );
};
