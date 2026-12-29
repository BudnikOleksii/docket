import type { Meta, StoryObj } from '@storybook/react-vite';

import { expect, fn } from 'storybook/test';

import { RadioGroup } from '@docket/ui/src/radio-group/RadioGroup';

const DESKTOP_AREA = 36;
const PHONE_AREA = 44;
const HALF = 2;
const INSIDE = 1;
const LINE_HEIGHT = 20;
const LONG_LABEL =
  'As the system says, which means light during the day and dark in the evening, when the system changes by itself';
const LONG_WORD = 'verylongword'.repeat(DESKTOP_AREA / HALF);

const meta = {
  title: 'UI/RadioGroup',
  component: RadioGroup,
  args: {
    title: 'Theme',
    optionList: [
      { value: 'system', label: 'System' },
      { value: 'light', label: 'Light' },
      { value: 'dark', label: 'Dark' },
    ],
    value: 'system',
    onChange: fn(),
  },
  render: (args) => (
    <div style={{ padding: 'var(--space-24)' }}>
      <RadioGroup {...args} />
    </div>
  ),
} satisfies Meta<typeof RadioGroup>;

export default meta;

type Story = StoryObj<typeof meta>;
type Play = NonNullable<Story['play']>;

const getToken = (name: string): string => {
  const probe = document.createElement('span');
  probe.style.color = `var(${name})`;
  document.body.append(probe);
  const { color } = getComputedStyle(probe);
  probe.remove();

  return color;
};

/** Presses the upper right corner of an option, which is beyond its circle and its words. */
const expectArea =
  (size: number): Play =>
  async ({ args, canvas, userEvent }) => {
    const heightList = canvas
      .getAllByRole('radio')
      .map((radio) => radio.closest('label')?.getBoundingClientRect().height);

    await expect(heightList).toEqual([size, size, size]);

    const words = canvas.getByText('Dark');
    const area = words.closest('label');
    const { right, top } = area?.getBoundingClientRect() ?? new DOMRect();
    const corner = document.elementFromPoint(right - INSIDE, top + INSIDE);

    await expect(corner).toBe(area);

    if (corner !== null) {
      await userEvent.click(corner);
    }

    await expect(args.onChange).toHaveBeenCalledExactlyOnceWith('dark');
  };

const expectColors: Play = async ({ canvas }) => {
  const chosen = canvas.getByRole('radio', { name: 'System' });
  const other = canvas.getByRole('radio', { name: 'Light' });

  await expect(getComputedStyle(other).borderTopColor).toBe(getToken('--outline'));
  await expect(getComputedStyle(other, '::before').content).toBe('none');
  await expect(getComputedStyle(chosen).borderTopColor).toBe(getToken('--primary'));
  await expect(getComputedStyle(chosen, '::before').backgroundColor).toBe(getToken('--primary'));
};

export const WideLight: Story = {
  globals: { theme: 'light', viewport: { value: 'desktop' } },
  play: async (context) => {
    await expectColors(context);
    await expectArea(DESKTOP_AREA)(context);
  },
};

export const WideDark: Story = {
  ...WideLight,
  globals: { theme: 'dark', viewport: { value: 'desktop' } },
};

export const NarrowLight: Story = {
  globals: { theme: 'light', viewport: { value: 'belowDesktop' } },
  play: expectArea(PHONE_AREA),
};

export const NarrowDark: Story = {
  ...NarrowLight,
  globals: { theme: 'dark', viewport: { value: 'belowDesktop' } },
};

export const FocusLight: Story = {
  globals: { theme: 'light' },
  play: async ({ canvas, userEvent }) => {
    await userEvent.tab();
    const chosen = canvas.getByRole('radio', { name: 'System' });
    const { outlineStyle, outlineWidth, outlineColor } = getComputedStyle(chosen);

    await expect(chosen).toHaveFocus();
    await expect({ outlineStyle, outlineWidth, outlineColor }).toEqual({
      outlineStyle: 'solid',
      outlineWidth: '2px',
      outlineColor: getToken('--primary'),
    });
  },
};

export const FocusDark: Story = { ...FocusLight, globals: { theme: 'dark' } };

export const LongWordsLight: Story = {
  args: {
    optionList: [
      { value: 'system', label: LONG_LABEL },
      { value: 'light', label: LONG_WORD },
      { value: 'dark', label: 'Dark' },
    ],
  },
  globals: { theme: 'light', viewport: { value: 'phone' } },
  play: async ({ canvas }) => {
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);

    const wordsList = [canvas.getByText(LONG_LABEL), canvas.getByText(LONG_WORD)];
    const hiddenList = wordsList.filter(
      ({ scrollWidth, clientWidth, offsetHeight }) =>
        scrollWidth > clientWidth || offsetHeight <= LINE_HEIGHT,
    );

    await expect(hiddenList).toEqual([]);
  },
};

export const LongWordsDark: Story = {
  ...LongWordsLight,
  globals: { theme: 'dark', viewport: { value: 'phone' } },
};
