import type { PropsWithChildren } from 'react';

/** A link to a screen of Docket. The app gives it, because only the app knows its routes. */
export type ScreenLinkProps = PropsWithChildren<{
  className?: string | undefined;
  /** `true` when the open page belongs to that screen; the screen itself is `page`. */
  'aria-current'?: 'page' | 'true' | undefined;
}>;
