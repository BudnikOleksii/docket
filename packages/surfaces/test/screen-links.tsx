import type { FC } from 'react';

import { screen, within } from '@testing-library/react';

import type { ScreenLinkProps } from '@docket/entities/src/item/ui/screen-link-props';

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

interface BarLink {
  name: string;
  href: string | null;
  current: string | null;
}

/** The links of the top bar as the user gets them. */
export const getBarLinkList = (): BarLink[] =>
  within(within(screen.getByRole('banner')).getByRole('navigation'))
    .getAllByRole('link')
    .map((link) => ({
      name: link.textContent,
      href: link.getAttribute('href'),
      current: link.getAttribute('aria-current'),
    }));
