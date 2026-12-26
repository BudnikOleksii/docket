import type { FC } from 'react';

import type { ItemLinkProps } from '@docket/entities/src/item/ui/item-link-props';

/** What the app gives, without a router. */
export const ItemLink: FC<ItemLinkProps> = ({
  repository: { owner, name },
  number,
  className,
  ref,
  children,
}) => (
  <a ref={ref} className={className} href={`/${owner}/${name}/${number}`}>
    {children}
  </a>
);
