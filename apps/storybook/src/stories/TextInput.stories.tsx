import type { Meta, StoryObj } from '@storybook/react-vite';

import { expect, fn } from 'storybook/test';

import { TextInput } from '@docket/ui/src/text-input/TextInput';

const LETTER_COUNT = 300;
const LONG_WORD = 'a'.repeat(LETTER_COUNT);
const MIN_HEIGHT = 36;
const MIN_TOUCH_HEIGHT = 44;
const NOTE = 'The title has more than 256 characters.';

const meta = {
  title: 'UI/TextInput',
  component: TextInput,
  args: { label: 'Title', value: 'A title', onChange: fn() },
} satisfies Meta<typeof TextInput>;

export default meta;

type Story = StoryObj<typeof meta>;
type Play = NonNullable<Story['play']>;

const expectHeightOf =
  (minHeight: number): Play =>
  async ({ canvas }) => {
    const { height } = canvas.getByRole('textbox').getBoundingClientRect();

    await expect(height).toBeGreaterThanOrEqual(minHeight);
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
  };

export const WithTextLight: Story = {
  globals: { theme: 'light' },
  play: async ({ canvas }) => {
    const field = canvas.getByRole('textbox', { name: 'Title' });
    field.focus();
    const { outlineStyle, outlineWidth, borderTopWidth } = getComputedStyle(field);

    await expect({ outlineStyle, outlineWidth, borderTopWidth }).toEqual({
      outlineStyle: 'solid',
      outlineWidth: '2px',
      borderTopWidth: '1px',
    });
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

export const LongTextWideLight: Story = {
  args: { value: LONG_WORD },
  globals: { theme: 'light', viewport: { value: 'desktop' } },
  play: expectHeightOf(MIN_HEIGHT),
};

export const LongTextWideDark: Story = {
  ...LongTextWideLight,
  globals: { theme: 'dark', viewport: { value: 'desktop' } },
};

export const LongTextNarrowLight: Story = {
  args: { value: LONG_WORD },
  globals: { theme: 'light', viewport: { value: 'belowDesktop' } },
  play: expectHeightOf(MIN_TOUCH_HEIGHT),
};

export const LongTextNarrowDark: Story = {
  ...LongTextNarrowLight,
  globals: { theme: 'dark', viewport: { value: 'belowDesktop' } },
};

export const ReadOnlyLight: Story = {
  args: { readOnly: true },
  globals: { theme: 'light' },
  play: async ({ canvas, userEvent }) => {
    const field = canvas.getByRole('textbox');
    await userEvent.click(field);
    await userEvent.keyboard('No');

    await expect(field).toHaveFocus();
    await expect(field).toHaveValue('A title');
  },
};

export const ReadOnlyDark: Story = { ...ReadOnlyLight, globals: { theme: 'dark' } };
