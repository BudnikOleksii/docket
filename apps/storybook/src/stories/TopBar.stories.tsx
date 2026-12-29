import type { Meta, StoryObj } from '@storybook/react-vite';
import type { FC } from 'react';

import { expect, within } from 'storybook/test';

import type { TopBarLink, TopBarLinkProps } from '@docket/ui/src/top-bar/TopBar';
import { TopBar } from '@docket/ui/src/top-bar/TopBar';

const NAME = 'Docket';
const NOTE = 'Updated 2 minutes ago';
const WIDTH = '880px';
const WIDE_WIDTH = '1200px';
const BAR_HEIGHT = 57;
const LINK_HEIGHT = 44;
const LINE_HEIGHT = 20;
const STRONG = '600';
const NORMAL = '400';

const Link: FC<TopBarLinkProps> = ({ children, ...props }) => (
  <a href="#place" {...props}>
    {children}
  </a>
);

const LINK_LIST: readonly TopBarLink[] = [
  { label: 'Queue', Link, current: 'page' },
  { label: 'Settings', Link },
];
const UK_LINK_LIST: readonly TopBarLink[] = [
  { label: 'Черга', Link },
  { label: 'Налаштування', Link, current: 'page' },
];
const UK_NOTE = 'Оновлено 22 хвилини тому';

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

const getTextHeight = (element: HTMLElement): number => {
  const range = document.createRange();
  range.selectNodeContents(element);

  return range.getBoundingClientRect().height;
};

const checkBar = async (banner: HTMLElement): Promise<void> => {
  const linkList = within(banner).getAllByRole('link');

  await document.fonts.ready;
  await expect(banner.getBoundingClientRect().height).toBe(BAR_HEIGHT);
  await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
  await Promise.all(
    linkList.map(async (link) => {
      await expect(link.getBoundingClientRect().height).toBeGreaterThanOrEqual(LINK_HEIGHT);
      await expect(getTextHeight(link)).toBeLessThanOrEqual(LINE_HEIGHT);
      await expect(getComputedStyle(link).fontWeight).toBe(
        link.hasAttribute('aria-current') ? STRONG : NORMAL,
      );
    }),
  );
};

export const WithLinksLight: Story = {
  args: { linkList: LINK_LIST },
  globals: { theme: 'light', viewport: { value: 'wide' } },
  play: async ({ canvas }) => {
    await checkBar(canvas.getByRole('banner'));
  },
};

export const WithLinksDark: Story = {
  ...WithLinksLight,
  globals: { theme: 'dark', viewport: { value: 'wide' } },
};

export const NarrowWithLinksLight: Story = {
  args: { linkList: UK_LINK_LIST, note: UK_NOTE },
  globals: { theme: 'light', viewport: { value: 'phone' } },
  play: async ({ canvas }) => {
    const banner = canvas.getByRole('banner');
    const note = canvas.getByText(UK_NOTE);

    await checkBar(banner);
    await expect(note.scrollWidth).toBeLessThanOrEqual(note.clientWidth);
    await expect(note.getBoundingClientRect().right).toBeLessThanOrEqual(window.innerWidth);
    await expect(getTextHeight(note)).toBeLessThanOrEqual(BAR_HEIGHT);
  },
};

export const NarrowWithLinksDark: Story = {
  ...NarrowWithLinksLight,
  globals: { theme: 'dark', viewport: { value: 'phone' } },
};
