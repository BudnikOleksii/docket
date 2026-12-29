import type { Meta, StoryObj } from '@storybook/react-vite';

import { expect, fn } from 'storybook/test';

import { Button, getButtonClassName } from '@docket/ui/src/button/Button';

const DESKTOP_HEIGHT = 36;
const NARROW_HEIGHT = 44;
const DISABLED_OPACITY = '0.5';
const FOCUS_RING = { outlineStyle: 'solid', outlineWidth: '2px', outlineOffset: '2px' };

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
      <a className={getButtonClassName('primary')} href="#repositories">
        Add a repository
      </a>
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
    ).toEqual([DESKTOP_HEIGHT, DESKTOP_HEIGHT, DESKTOP_HEIGHT, DESKTOP_HEIGHT, DESKTOP_HEIGHT]);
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
    ).toEqual([NARROW_HEIGHT, NARROW_HEIGHT, NARROW_HEIGHT, NARROW_HEIGHT, NARROW_HEIGHT]);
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
  play: async ({ canvasElement }) => {
    const styleList = getControlList(canvasElement).map((control) => getComputedStyle(control));

    await expect(styleList.map(({ opacity }) => opacity)).toEqual([
      DISABLED_OPACITY,
      DISABLED_OPACITY,
    ]);
    await expect(styleList.map(({ cursor }) => cursor)).toEqual(['not-allowed', 'not-allowed']);
  },
};

export const DisabledWithFocusLight: Story = {
  args: { onClick: fn(), children: 'Approve', 'aria-disabled': true },
  globals: { theme: 'light' },
  render: (args) => <Button {...args} />,
  play: async ({ args, canvas, userEvent }) => {
    const button = canvas.getByRole('button');

    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard(' ');
    button.click();

    await expect(args.onClick).not.toHaveBeenCalled();
    await expect(button).toHaveFocus();
    await expect(button).toHaveStyle({ ...FOCUS_RING, opacity: DISABLED_OPACITY });
    await expect(button).toHaveStyle({ cursor: 'not-allowed' });
    await expect(button).toHaveAttribute('aria-disabled', 'true');
  },
};

export const DisabledWithFocusOutline: Story = {
  ...DisabledWithFocusLight,
  args: { ...DisabledWithFocusLight.args, onClick: fn(), variant: 'outline' },
};

export const DisabledWithFocusDark: Story = {
  ...DisabledWithFocusLight,
  globals: { theme: 'dark' },
};

export const FocusedLight: Story = {
  globals: { theme: 'light' },
  render: () => <Button variant="outline">Seen</Button>,
  play: async ({ canvas, userEvent }) => {
    const button = canvas.getByRole('button');

    await userEvent.tab();

    await expect(button).toHaveFocus();
    await expect(button).toHaveStyle(FOCUS_RING);
  },
};

export const FocusedDark: Story = {
  ...FocusedLight,
  globals: { theme: 'dark' },
};
