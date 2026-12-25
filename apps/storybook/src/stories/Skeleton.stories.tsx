import type { Meta, StoryObj } from '@storybook/react-vite';

import { expect } from 'storybook/test';

import { Skeleton } from '@docket/ui/src/skeleton/Skeleton';

const NO_HEIGHT = 0;
const TRANSPARENT = 'rgba(0, 0, 0, 0)';

const meta = {
  title: 'UI/Skeleton',
  component: Skeleton,
  args: { width: '62%' },
} satisfies Meta<typeof Skeleton>;

export default meta;

type Story = StoryObj<typeof meta>;

export const BarLight: Story = {
  globals: { theme: 'light' },
  play: async ({ canvasElement }) => {
    const bar = canvasElement.querySelector('[aria-hidden="true"]');

    if (bar === null) {
      throw new Error('The skeleton is missing');
    }

    await expect(bar.getBoundingClientRect().height).toBeGreaterThan(NO_HEIGHT);
    await expect(getComputedStyle(bar).backgroundColor).not.toBe(TRANSPARENT);
  },
};

export const BarDark: Story = { ...BarLight, globals: { theme: 'dark' } };
