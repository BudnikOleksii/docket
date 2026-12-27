import type { Meta, StoryObj } from '@storybook/react-vite';

import { expect, fn } from 'storybook/test';

import { Textarea } from '@docket/ui/src/textarea/Textarea';

const LETTER_COUNT = 200;
const LONG_WORD = 'a'.repeat(LETTER_COUNT);
const NARROW_WIDTH = 280;
const NOTE = 'The text has more than 65,536 characters.';

const meta = {
  title: 'UI/Textarea',
  component: Textarea,
  args: { label: 'Your answer', value: 'Yes.', onChange: fn() },
} satisfies Meta<typeof Textarea>;

export default meta;

type Story = StoryObj<typeof meta>;

export const WithTextLight: Story = {
  globals: { theme: 'light' },
  play: async ({ canvas }) => {
    const field = canvas.getByRole('textbox', { name: 'Your answer' });
    field.focus();
    const { resize, outlineStyle } = getComputedStyle(field);

    await expect({ resize, outlineStyle }).toEqual({ resize: 'vertical', outlineStyle: 'solid' });
  },
};

export const WithTextDark: Story = { ...WithTextLight, globals: { theme: 'dark' } };

export const NotValidLight: Story = {
  args: { 'aria-invalid': true, note: NOTE },
  globals: { theme: 'light' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('textbox')).toHaveAccessibleDescription(NOTE);
  },
};

export const NotValidDark: Story = { ...NotValidLight, globals: { theme: 'dark' } };

export const LongWordLight: Story = {
  args: { value: LONG_WORD },
  globals: { theme: 'light' },
  decorators: [(renderStory) => <div style={{ width: `${NARROW_WIDTH}px` }}>{renderStory()}</div>],
  play: async ({ canvas }) => {
    const field = canvas.getByRole('textbox');

    await expect(field.getBoundingClientRect().width).toBe(NARROW_WIDTH);
    await expect(field.scrollWidth).toBe(field.clientWidth);
  },
};

export const LongWordDark: Story = { ...LongWordLight, globals: { theme: 'dark' } };

export const ReadOnlyLight: Story = {
  args: { readOnly: true },
  globals: { theme: 'light' },
  play: async ({ canvas, userEvent }) => {
    const field = canvas.getByRole('textbox');
    await userEvent.click(field);
    await userEvent.keyboard('No');

    await expect(field).toHaveFocus();
    await expect(field).toHaveValue('Yes.');
  },
};

export const ReadOnlyDark: Story = { ...ReadOnlyLight, globals: { theme: 'dark' } };
