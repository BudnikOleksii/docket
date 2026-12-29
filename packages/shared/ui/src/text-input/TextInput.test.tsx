import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { TextInput } from './TextInput';

const LABEL = 'Title';
const NOTE = 'The title is too long.';
const NOTE_ELEMENT = (
  <span role="alert">
    <span lang="en">owner/demo</span> is in the list.
  </span>
);

describe('TextInput', () => {
  it('has the label as its name and nothing else to say', () => {
    render(<TextInput label={LABEL} />);
    const field = screen.getByRole('textbox', { name: LABEL });

    expect(screen.getByText(LABEL)).toBeVisible();
    expect(field).not.toHaveAccessibleDescription();
    expect(field).toBeValid();
  });

  it('has the note about a text that is not valid as its description', () => {
    render(<TextInput aria-invalid label={LABEL} note={NOTE} />);
    const field = screen.getByRole('textbox', { name: LABEL });

    expect(field).toHaveAccessibleDescription(NOTE);
    expect(field).toBeInvalid();
  });

  it('has a note that is an element as its description', () => {
    render(<TextInput label={LABEL} note={NOTE_ELEMENT} />);

    expect(screen.getByRole('textbox')).toHaveAccessibleDescription('owner/demo is in the list.');
    expect(screen.getByRole('alert')).toBeVisible();
  });

  it('keeps the focus and the text when it becomes read only', async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn<() => void>();
    const { rerender } = render(<TextInput label={LABEL} value="Yes" onChange={handleChange} />);
    const field = screen.getByRole('textbox');
    await user.click(field);
    rerender(<TextInput readOnly label={LABEL} value="Yes" onChange={handleChange} />);
    await user.keyboard('No');

    expect(field).toHaveFocus();
    expect(field).toHaveValue('Yes');
    expect(handleChange).not.toHaveBeenCalled();
  });

  it('is one line: Enter and a pasted line break get nothing into its text', async () => {
    const user = userEvent.setup();
    render(<TextInput label={LABEL} />);
    const field = screen.getByRole('textbox');
    await user.click(field);
    await user.keyboard('a{Enter}');
    await user.paste('b\nc');

    expect(field).toHaveValue('abc');
  });
});
