import type { Meta, StoryObj } from '@storybook/react-vite';

import { expect, fn } from 'storybook/test';

import { Alert } from '@docket/ui/src/alert/Alert';

const ACTION_LABEL = 'Try again';
const TONE_COUNT = 3;

const meta = {
  title: 'UI/Alert',
  component: Alert,
  args: { children: 'The API does not answer.', tone: 'warning' },
} satisfies Meta<typeof Alert>;

export default meta;

type Story = StoryObj<typeof meta>;

export const TonesLight: Story = {
  globals: { theme: 'light' },
  render: () => (
    <div style={{ display: 'grid', gap: 'var(--space-8)' }}>
      <Alert tone="success">Approved.</Alert>
      <Alert tone="warning">The API does not answer. This is older data.</Alert>
      <Alert tone="error">The API does not answer.</Alert>
    </div>
  ),
  play: async ({ canvas }) => {
    const colorList = [...canvas.getAllByRole('status'), canvas.getByRole('alert')].map(
      (alert) => getComputedStyle(alert).backgroundColor,
    );

    await expect(colorList).toHaveLength(TONE_COUNT);
    await expect(new Set(colorList).size).toBe(TONE_COUNT);
  },
};

export const TonesDark: Story = { ...TonesLight, globals: { theme: 'dark' } };

export const WarningWithButtonLight: Story = {
  args: { action: { label: ACTION_LABEL, onClick: fn() } },
  globals: { theme: 'light' },
  play: async ({ args, canvas, userEvent }) => {
    const button = canvas.getByRole('button', { name: ACTION_LABEL });
    const { color } = getComputedStyle(canvas.getByRole('status'));

    await userEvent.click(button);

    await expect(args.action?.onClick).toHaveBeenCalledOnce();
    await expect(getComputedStyle(button)).toMatchObject({ color, borderTopColor: color });
  },
};

export const WarningWithButtonDark: Story = {
  ...WarningWithButtonLight,
  globals: { theme: 'dark' },
};

export const ErrorWithButtonLight: Story = {
  args: { tone: 'error', action: { label: ACTION_LABEL, onClick: fn() } },
  globals: { theme: 'light' },
  play: async ({ canvas }) => {
    const button = canvas.getByRole('button', { name: ACTION_LABEL });
    const { color } = getComputedStyle(canvas.getByRole('alert'));

    await expect(getComputedStyle(button)).toMatchObject({ color, borderTopColor: color });
  },
};

export const ErrorWithButtonDark: Story = { ...ErrorWithButtonLight, globals: { theme: 'dark' } };
