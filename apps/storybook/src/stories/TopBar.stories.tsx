import type { Meta, StoryObj } from '@storybook/react-vite';

import { expect } from 'storybook/test';

import { TopBar } from '@docket/ui/src/top-bar/TopBar';

const NAME = 'Docket';
const NOTE = 'Updated 2 minutes ago';
const WIDTH = '880px';
const WIDE_WIDTH = '1200px';

const meta = {
  title: 'UI/TopBar',
  component: TopBar,
  args: { name: NAME, note: NOTE },
} satisfies Meta<typeof TopBar>;

export default meta;

type Story = StoryObj<typeof meta>;

const getContentWidth = (banner: HTMLElement): string | undefined => {
  const content = banner.firstElementChild;

  return content === null ? undefined : getComputedStyle(content).maxWidth;
};

export const NormalLight: Story = {
  globals: { theme: 'light' },
  play: async ({ canvas }) => {
    await expect(getContentWidth(canvas.getByRole('banner'))).toBe(WIDTH);
  },
};

export const NormalDark: Story = { ...NormalLight, globals: { theme: 'dark' } };

export const WideLight: Story = {
  args: { isWide: true },
  globals: { theme: 'light' },
  play: async ({ canvas }) => {
    await expect(getContentWidth(canvas.getByRole('banner'))).toBe(WIDE_WIDTH);
  },
};

export const WideDark: Story = { ...WideLight, globals: { theme: 'dark' } };
