import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { TopBar } from './TopBar';

describe('TopBar', () => {
  it('is the banner of the page with the name and the note', () => {
    render(<TopBar name="Docket" note="Updated 2 minutes ago" />);

    expect(screen.getByRole('banner').textContent).toBe('DocketUpdated 2 minutes ago');
  });

  it('has only the name without a note', () => {
    render(<TopBar name="Docket" />);

    expect(screen.getByRole('banner').textContent).toBe('Docket');
  });
});
