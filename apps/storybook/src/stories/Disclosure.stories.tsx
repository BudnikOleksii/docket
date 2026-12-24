import type { Meta, StoryObj } from '@storybook/react-vite';

import { expect } from 'storybook/test';

import { Disclosure } from '@docket/ui/src/disclosure/Disclosure';
import { Typography } from '@docket/ui/src/typography/Typography';

const LABEL = '26 quiet merges';
const CONTENT = 'feat(ops): run the gates through one script';
const MINIMUM_HEIGHT = 44;

const meta = {
  title: 'UI/Disclosure',
  component: Disclosure,
  args: { label: LABEL, children: <Typography variant="text">{CONTENT}</Typography> },
} satisfies Meta<typeof Disclosure>;

export default meta;

type Story = StoryObj<typeof meta>;

const getMarkRotation = (toggle: HTMLElement): string | undefined => {
  const mark = toggle.querySelector('[aria-hidden="true"]');

  return mark === null ? undefined : getComputedStyle(mark).rotate;
};

export const ClosedLight: Story = {
  globals: { theme: 'light', viewport: { value: 'desktop' } },
  play: async ({ canvas }) => {
    const toggle = canvas.getByRole('button', { name: LABEL, expanded: false });

    await expect(canvas.getByText(CONTENT)).not.toBeVisible();
    await expect(getMarkRotation(toggle)).toBe('none');
    await expect(toggle.getBoundingClientRect().height).toBeGreaterThanOrEqual(MINIMUM_HEIGHT);
  },
};

export const ClosedDark: Story = {
  ...ClosedLight,
  globals: { theme: 'dark', viewport: { value: 'desktop' } },
};

export const OpenedLight: Story = {
  globals: { theme: 'light' },
  play: async ({ canvas, userEvent }) => {
    const toggle = canvas.getByRole('button', { name: LABEL });

    await expect(getMarkRotation(toggle)).toBe('none');
    await userEvent.click(toggle);

    await expect(canvas.getByText(CONTENT)).toBeVisible();
    await expect(getMarkRotation(toggle)).toBe('90deg');
  },
};

export const OpenedDark: Story = { ...OpenedLight, globals: { theme: 'dark' } };

export const OpenAtFirst: Story = {
  args: { defaultOpen: true },
  play: async ({ canvas }) => {
    const toggle = canvas.getByRole('button', { name: LABEL, expanded: true });

    await expect(canvas.getByText(CONTENT)).toBeVisible();
    await expect(getMarkRotation(toggle)).toBe('90deg');
  },
};
