import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { Typography } from './Typography';
import classes from './Typography.module.scss';

describe('Typography', () => {
  it('keeps the look when the element changes', () => {
    render(
      <Typography as="h2" variant="cardTitle">
        Approval needed
      </Typography>,
    );

    const heading = screen.getByRole('heading', { level: 2, name: 'Approval needed' });

    expect(heading).toHaveClass(String(classes['cardTitle']));
    expect(heading).not.toHaveClass(String(classes['section']));
  });

  it.each([
    ['title', 'H1'],
    ['section', 'H2'],
    ['cardTitle', 'H3'],
    ['text', 'P'],
    ['note', 'P'],
    ['code', 'CODE'],
  ] as const)('gives the look %s the element %s by default', (variant, tagName) => {
    render(<Typography variant={variant}>Docket</Typography>);

    expect(screen.getByText('Docket').tagName).toBe(tagName);
  });

  it('gives its element to a ref, so that it can take the focus', () => {
    const handleRef = vi.fn<(element: HTMLElement | null) => void>();
    render(
      <Typography ref={handleRef} tabIndex={-1} variant="title">
        Queue
      </Typography>,
    );
    const heading = screen.getByRole('heading', { name: 'Queue' });
    heading.focus();

    expect(handleRef).toHaveBeenCalledExactlyOnceWith(heading);
    expect(heading).toHaveFocus();
  });
});
