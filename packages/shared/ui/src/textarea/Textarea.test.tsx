import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Textarea } from './Textarea';

const LABEL = 'Your answer';
const NOTE = 'The text is too long.';

describe('Textarea', () => {
  it('has the label as its name and nothing else to say', () => {
    render(<Textarea label={LABEL} />);
    const field = screen.getByRole('textbox', { name: LABEL });

    expect(screen.getByText(LABEL)).toBeVisible();
    expect(field).not.toHaveAccessibleDescription();
    expect(field).toBeValid();
  });

  it('has the note about a text that is not valid as its description', () => {
    render(<Textarea aria-invalid label={LABEL} note={NOTE} />);
    const field = screen.getByRole('textbox', { name: LABEL });

    expect(field).toHaveAccessibleDescription(NOTE);
    expect(field).toBeInvalid();
  });

  it('keeps the focus and the text when it becomes read only', async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn<() => void>();
    const { rerender } = render(<Textarea label={LABEL} value="Yes" onChange={handleChange} />);
    const field = screen.getByRole('textbox');
    await user.click(field);
    rerender(<Textarea readOnly label={LABEL} value="Yes" onChange={handleChange} />);
    await user.keyboard('No');

    expect(field).toHaveFocus();
    expect(field).toHaveValue('Yes');
    expect(handleChange).not.toHaveBeenCalled();
  });
});
