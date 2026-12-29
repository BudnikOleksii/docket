import type { UserEvent } from '@testing-library/user-event';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Button, getButtonClassName } from './Button';

describe('getButtonClassName', () => {
  it.each(['primary', 'outline'] as const)(
    'gives a link of the caller the look of a button that is %s',
    (variant) => {
      render(
        <>
          <Button href="/settings" variant={variant}>
            Settings
          </Button>
          <a className={getButtonClassName(variant)} href="/">
            Queue
          </a>
        </>,
      );

      expect(screen.getByRole('link', { name: 'Queue' }).className).toBe(
        screen.getByRole('link', { name: 'Settings' }).className,
      );
      expect(getButtonClassName(variant)).not.toBe('');
    },
  );
});

describe('Button', () => {
  it('is a link when it has an address', () => {
    render(
      <Button href="/settings" variant="outline">
        Settings
      </Button>,
    );

    expect(screen.getByRole('link', { name: 'Settings' })).toHaveAttribute('href', '/settings');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it.each([
    { way: 'a click', act: (user: UserEvent) => user.click(screen.getByRole('button')) },
    { way: 'Enter', act: (user: UserEvent) => user.keyboard('{Enter}') },
    { way: 'Space', act: (user: UserEvent) => user.keyboard(' ') },
  ])('runs its action once for $way', async ({ act }) => {
    const user = userEvent.setup();
    const handleClick = vi.fn<() => void>();

    render(
      <Button variant="primary" onClick={handleClick}>
        Seen
      </Button>,
    );
    screen.getByRole('button', { name: 'Seen' }).focus();
    await act(user);

    expect(handleClick).toHaveBeenCalledOnce();
  });

  it('does not send a form unless it is asked to', () => {
    render(
      <>
        <Button variant="outline">Comment</Button>
        <Button type="submit" variant="primary">
          Approve
        </Button>
      </>,
    );

    expect(screen.getByRole('button', { name: 'Comment' })).toHaveAttribute('type', 'button');
    expect(screen.getByRole('button', { name: 'Approve' })).toHaveAttribute('type', 'submit');
  });

  it.each([
    { way: 'a click', act: (user: UserEvent) => user.click(screen.getByRole('button')) },
    { way: 'Enter', act: (user: UserEvent) => user.keyboard('{Enter}') },
    { way: 'Space', act: (user: UserEvent) => user.keyboard(' ') },
  ])('does nothing for $way and keeps the focus with aria-disabled', async ({ act }) => {
    const handleClick = vi.fn<() => void>();
    const handleSubmit = vi.fn<() => void>();
    render(
      <form onSubmit={handleSubmit}>
        <Button aria-disabled type="submit" variant="primary" onClick={handleClick}>
          Approve
        </Button>
      </form>,
    );
    const button = screen.getByRole('button', { name: 'Approve' });
    button.focus();
    await act(userEvent.setup());

    expect(handleClick).not.toHaveBeenCalled();
    expect(handleSubmit).not.toHaveBeenCalled();
    expect(button).toHaveFocus();
    expect(button).toHaveAttribute('aria-disabled', 'true');
  });

  it('does nothing for a click with aria-disabled as a text, which has the same look', async () => {
    const handleClick = vi.fn<() => void>();
    render(
      <Button aria-disabled="true" variant="primary" onClick={handleClick}>
        Approve
      </Button>,
    );
    await userEvent.setup().click(screen.getByRole('button', { name: 'Approve' }));

    expect(handleClick).not.toHaveBeenCalled();
  });
});
