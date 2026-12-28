import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Disclosure } from './Disclosure';

const LABEL = '26 quiet merges';
const CONTENT = 'docs: add stories to the backlog';
const NO_REQUEST = 0;
const ONE_REQUEST = 1;

describe('Disclosure', () => {
  it('opens and closes with the mouse', async () => {
    const user = userEvent.setup();

    render(<Disclosure label={LABEL}>{CONTENT}</Disclosure>);
    expect(screen.getByText(CONTENT)).not.toBeVisible();

    await user.click(screen.getByRole('button', { name: LABEL }));
    expect(screen.getByText(CONTENT)).toBeVisible();

    await user.click(screen.getByRole('button', { name: LABEL }));
    expect(screen.getByText(CONTENT)).not.toBeVisible();
  });

  it('opens with Enter, closes with Space and keeps the focus', async () => {
    const user = userEvent.setup();

    render(<Disclosure label={LABEL}>{CONTENT}</Disclosure>);

    await user.tab();
    await user.keyboard('{Enter}');
    expect(screen.getByText(CONTENT)).toBeVisible();

    await user.keyboard(' ');
    expect(screen.getByText(CONTENT)).not.toBeVisible();
    expect(screen.getByRole('button', { name: LABEL })).toHaveFocus();
  });

  it('tells assistive technology whether it is open, and what it opens', async () => {
    const user = userEvent.setup();

    render(<Disclosure label={LABEL}>{CONTENT}</Disclosure>);

    const button = screen.getByRole('button', { name: LABEL });

    expect(button).toHaveAttribute('aria-expanded', 'false');

    await user.click(button);

    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(button).toHaveAttribute('aria-controls', screen.getByText(CONTENT).id);
  });

  it('is open at first when the page asks for it', () => {
    render(
      <Disclosure defaultOpen label={LABEL}>
        {CONTENT}
      </Disclosure>,
    );

    expect(screen.getByText(CONTENT)).toBeVisible();
    expect(screen.getByRole('button', { name: LABEL })).toHaveAttribute('aria-expanded', 'true');
  });

  describe('that the page opens later', () => {
    const handleToggle = vi.fn<(isOpen: boolean) => void>();
    const renderWith = (openRequestCount: number) => (
      <Disclosure label={LABEL} openRequestCount={openRequestCount} onToggle={handleToggle}>
        {CONTENT}
      </Disclosure>
    );

    it('opens and tells the page so', () => {
      handleToggle.mockClear();
      const { rerender } = render(renderWith(NO_REQUEST));
      expect(screen.getByText(CONTENT)).not.toBeVisible();

      rerender(renderWith(ONE_REQUEST));
      expect(screen.getByText(CONTENT)).toBeVisible();
      expect(handleToggle.mock.calls).toEqual([[true]]);
    });

    it('stays closed after the user has closed it', async () => {
      const { rerender } = render(renderWith(ONE_REQUEST));
      expect(screen.getByText(CONTENT)).toBeVisible();

      await userEvent.setup().click(screen.getByRole('button', { name: LABEL }));
      rerender(renderWith(ONE_REQUEST));
      expect(screen.getByText(CONTENT)).not.toBeVisible();

      rerender(renderWith(NO_REQUEST));
      expect(screen.getByText(CONTENT)).not.toBeVisible();
    });
  });

  it('tells the page each time whether it was opened or closed', async () => {
    const user = userEvent.setup();
    const handleToggle = vi.fn<(isOpen: boolean) => void>();

    render(
      <Disclosure label={LABEL} onToggle={handleToggle}>
        {CONTENT}
      </Disclosure>,
    );
    expect(handleToggle).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: LABEL }));
    await user.click(screen.getByRole('button', { name: LABEL }));

    expect(handleToggle.mock.calls).toEqual([[true], [false]]);
  });

  it('is a heading of the page when it is asked to', () => {
    render(
      <Disclosure headingElement="h2" label={LABEL}>
        {CONTENT}
      </Disclosure>,
    );

    expect(screen.getByRole('heading', { level: 2, name: LABEL })).toContainElement(
      screen.getByRole('button', { name: LABEL }),
    );
  });
});
