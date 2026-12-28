import type { Meta, StoryObj } from '@storybook/react-vite';

import { expect, fn } from 'storybook/test';

import { Checkbox } from '@docket/ui/src/checkbox/Checkbox';
import { Typography } from '@docket/ui/src/typography/Typography';

const NAME = 'First question';
const DESKTOP_AREA = 36;
const PHONE_AREA = 44;
const HALF = 2;
const INSIDE = 1;

const meta = {
  title: 'UI/Checkbox',
  component: Checkbox,
  args: { labelledBy: 'question', isChecked: false, onChange: fn() },
  render: (args) => (
    <div style={{ display: 'flex', gap: 'var(--space-12)', padding: 'var(--space-24)' }}>
      <Checkbox {...args} />
      <Typography id="question" variant="text">
        {NAME}
      </Typography>
    </div>
  ),
} satisfies Meta<typeof Checkbox>;

export default meta;

type Story = StoryObj<typeof meta>;
type Play = NonNullable<Story['play']>;

/** What is under the pointer in two corners of a square around the box. */
const getCornerList = (checkbox: HTMLElement, size: number): (Element | null)[] => {
  const { width, height, left, top } = checkbox.getBoundingClientRect();
  const reach = size / HALF - INSIDE;
  const centerX = left + width / HALF;
  const centerY = top + height / HALF;

  return [
    document.elementFromPoint(centerX - reach, centerY - reach),
    document.elementFromPoint(centerX + reach, centerY + reach),
  ];
};

/** Presses the area, and not only the box in its middle. */
const expectArea =
  (size: number): Play =>
  async ({ args, canvas, userEvent }) => {
    const checkbox = canvas.getByRole('checkbox', { name: NAME });
    const area = checkbox.parentElement;

    await expect(getCornerList(checkbox, size)).toEqual([area, area]);
    await expect(area?.getBoundingClientRect().width).toBeGreaterThanOrEqual(size);
    await expect(area?.getBoundingClientRect().height).toBeGreaterThanOrEqual(size);

    if (area !== null) {
      await userEvent.click(area);
    }

    await expect(args.onChange).toHaveBeenCalledExactlyOnceWith(!args.isChecked);
  };

const expectRing: Play = async ({ canvas, userEvent }) => {
  await userEvent.tab();
  const checkbox = canvas.getByRole('checkbox');

  await expect(checkbox).toHaveFocus();
  await expect(getComputedStyle(checkbox).outlineStyle).toBe('solid');
};

const getToken = (name: string): string => {
  const probe = document.createElement('span');
  probe.style.color = `var(${name})`;
  document.body.append(probe);
  const { color } = getComputedStyle(probe);
  probe.remove();

  return color;
};

export const NotTickedLight: Story = {
  globals: { theme: 'light', viewport: { value: 'desktop' } },
  play: async (context) => {
    await expectArea(DESKTOP_AREA)(context);
    await expect(getComputedStyle(context.canvas.getByRole('checkbox')).borderTopColor).toBe(
      getToken('--outline'),
    );
  },
};

export const NotTickedDark: Story = {
  ...NotTickedLight,
  globals: { theme: 'dark', viewport: { value: 'desktop' } },
};

export const TickedLight: Story = {
  args: { isChecked: true },
  globals: { theme: 'light', viewport: { value: 'belowDesktop' } },
  play: async (context) => {
    await expectArea(PHONE_AREA)(context);
    const checkbox = context.canvas.getByRole('checkbox');

    await expect(getComputedStyle(checkbox).backgroundColor).toBe(getToken('--primary'));
    await expect(getComputedStyle(checkbox, '::before').backgroundColor).toBe(
      getToken('--on-primary'),
    );
  },
};

export const TickedDark: Story = {
  ...TickedLight,
  globals: { theme: 'dark', viewport: { value: 'belowDesktop' } },
};

export const FocusLight: Story = { globals: { theme: 'light' }, play: expectRing };

export const FocusDark: Story = { globals: { theme: 'dark' }, play: expectRing };

export const FocusTickedLight: Story = {
  args: { isChecked: true },
  globals: { theme: 'light' },
  play: expectRing,
};

export const FocusTickedDark: Story = { ...FocusTickedLight, globals: { theme: 'dark' } };
