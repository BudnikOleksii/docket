import type { FC } from 'react';

import type { ScreenLinkProps } from '../src/item/ui/screen-link-props';

/** What the app gives, without a router. */
export const QueueLink: FC<ScreenLinkProps> = ({ children, ...props }) => (
  <a href="/" {...props}>
    {children}
  </a>
);

export const SettingsLink: FC<ScreenLinkProps> = ({ children, ...props }) => (
  <a href="/settings" {...props}>
    {children}
  </a>
);
