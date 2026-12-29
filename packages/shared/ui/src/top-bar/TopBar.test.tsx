import type { FC } from 'react';

import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { TopBarLinkProps } from './TopBar';

import { TopBar } from './TopBar';

const QueueLink: FC<TopBarLinkProps> = (props) => <a href="/" {...props} />;
const SettingsLink: FC<TopBarLinkProps> = (props) => <a href="/settings" {...props} />;

describe('TopBar', () => {
  it('is the banner of the page with the name and the note', () => {
    render(<TopBar name="Docket" note="Updated 2 minutes ago" />);

    expect(screen.getByRole('banner').textContent).toBe('DocketUpdated 2 minutes ago');
  });

  it('has only the name without a note', () => {
    render(<TopBar name="Docket" />);

    expect(screen.getByRole('banner').textContent).toBe('Docket');
  });

  it('has no navigation without links', () => {
    render(<TopBar name="Docket" />);

    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  });

  it.each([
    { current: 'page', marked: ['page', null] },
    { current: 'true', marked: ['true', null] },
    { current: undefined, marked: [null, null] },
  ] as const)(
    'has the links between the name and the note, with the mark $current',
    ({ current, marked }) => {
      render(
        <TopBar
          linkList={[
            { label: 'Queue', Link: QueueLink, current },
            { label: 'Settings', Link: SettingsLink },
          ]}
          name="Docket"
          note="Updated 2 minutes ago"
        />,
      );
      const linkList = within(screen.getByRole('navigation')).getAllByRole('link');

      expect(screen.getByRole('banner').textContent).toBe(
        'DocketQueueSettingsUpdated 2 minutes ago',
      );
      expect(linkList.map((link) => link.getAttribute('href'))).toEqual(['/', '/settings']);
      expect(linkList.map((link) => link.getAttribute('aria-current'))).toEqual(marked);
    },
  );
});
