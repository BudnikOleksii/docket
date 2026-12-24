import type { Meta, StoryObj } from '@storybook/react-vite';

import { expect } from 'storybook/test';

import { Button } from '@docket/ui/src/button/Button';

const DESKTOP_HEIGHT = 36;
const NARROW_HEIGHT = 44;

const meta = {
  title: 'UI/Button',
  component: Button,
  args: { variant: 'primary' },
  render: () => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-12)' }}>
      <Button variant="primary">Approve</Button>
      <Button variant="outline">Seen</Button>
      <Button href="#approve" variant="primary">
        Open the approval
      </Button>
      <Button href="#settings" variant="outline">
        Settings
      </Button>
    </div>
  ),
} satisfies Meta<typeof Button>;

export default meta;

type Story = StoryObj<typeof meta>;

const getControlList = (canvasElement: HTMLElement): HTMLElement[] => [
  ...canvasElement.querySelectorAll<HTMLElement>('button, a'),
];

export const DesktopLight: Story = {
  globals: { theme: 'light', viewport: { value: 'desktop' } },
  play: async ({ canvasElement }) => {
    await expect(
      getControlList(canvasElement).map((control) => control.getBoundingClientRect().height),
    ).toEqual([DESKTOP_HEIGHT, DESKTOP_HEIGHT, DESKTOP_HEIGHT, DESKTOP_HEIGHT]);
  },
};

export const DesktopDark: Story = {
  ...DesktopLight,
  globals: { theme: 'dark', viewport: { value: 'desktop' } },
};

export const NarrowLight: Story = {
  globals: { theme: 'light', viewport: { value: 'belowDesktop' } },
  play: async ({ canvasElement }) => {
    await expect(
      getControlList(canvasElement).map((control) => control.getBoundingClientRect().height),
    ).toEqual([NARROW_HEIGHT, NARROW_HEIGHT, NARROW_HEIGHT, NARROW_HEIGHT]);
  },
};

export const NarrowDark: Story = {
  ...NarrowLight,
  globals: { theme: 'dark', viewport: { value: 'belowDesktop' } },
};

export const Disabled: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 'var(--space-12)' }}>
      <Button disabled variant="primary">
        Approve
      </Button>
      <Button disabled variant="outline">
        Seen
      </Button>
    </div>
  ),
};
