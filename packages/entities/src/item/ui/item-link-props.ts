import type { PropsWithChildren, Ref } from 'react';

import type { WaitingItemDto } from '@docket/core/src/api-contract/types.gen';

/** A link to the page of an item in Docket. The app gives it, because only the app knows its routes. */
export type ItemLinkProps = PropsWithChildren<
  Pick<WaitingItemDto, 'number' | 'repository'> & {
    className?: string | undefined;
    /** So that a screen can move the focus to it. */
    ref?: Ref<HTMLAnchorElement> | undefined;
  }
>;
