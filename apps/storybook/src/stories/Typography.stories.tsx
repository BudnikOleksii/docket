import type { Meta, StoryObj } from '@storybook/react-vite';

import { expect, waitFor } from 'storybook/test';

import { Typography } from '@docket/ui/src/typography/Typography';

const LOOK_LIST = [
  { variant: 'title', text: '2 wait for you', fontSize: '28px' },
  { variant: 'section', text: 'Merged without you', fontSize: '18px' },
  { variant: 'cardTitle', text: 'The agent asks about A2', fontSize: '16px' },
  { variant: 'text', text: 'What is worth a look.', fontSize: '14px' },
  { variant: 'note', text: 'Updated 2 min ago', fontSize: '13px' },
  { variant: 'code', text: 'scripts/afk/queue.mjs', fontSize: '13px' },
] as const;

const UKRAINIAN_TEXT = 'Ґанок, їжак, єнот, індик і пів’яблука. Docket: 2 чекають на тебе';

const FONT_FILE_PATTERN = /ibm-plex-(?<face>\w+-\w+-\d+)-normal[^/"]*\.woff2/u;
const FONT_FILE_LIST = [
  'mono-cyrillic-400',
  'mono-latin-400',
  'sans-cyrillic-400',
  'sans-cyrillic-600',
  'sans-latin-400',
  'sans-latin-600',
];

const getRuleList = (sheet: CSSStyleSheet): CSSRule[] => [...sheet.cssRules];

const getDeclaredFontFileList = (): string[] =>
  [...document.styleSheets]
    .flatMap(getRuleList)
    .filter((rule) => rule instanceof CSSFontFaceRule)
    .flatMap((rule) => FONT_FILE_PATTERN.exec(rule.cssText)?.groups?.['face'] ?? []);

const getPlexFaceList = (): FontFace[] =>
  [...document.fonts].filter(({ family }) => family.includes('IBM Plex'));

const meta = {
  title: 'UI/Typography',
  component: Typography,
  args: { variant: 'text' },
} satisfies Meta<typeof Typography>;

export default meta;

type Story = StoryObj<typeof meta>;

export const LooksLight: Story = {
  globals: { theme: 'light', viewport: { value: 'wide' } },
  render: () => (
    <>
      {LOOK_LIST.map(({ variant, text }) => (
        <div key={variant}>
          <Typography variant={variant}>{text}</Typography>
        </div>
      ))}
    </>
  ),
  play: async ({ canvas }) => {
    await Promise.all(
      LOOK_LIST.map(async ({ text, fontSize }) => {
        await expect(getComputedStyle(canvas.getByText(text)).fontSize).toBe(fontSize);
      }),
    );
  },
};

export const LooksDark: Story = {
  ...LooksLight,
  globals: { theme: 'dark', viewport: { value: 'wide' } },
};

export const NarrowTitleLight: Story = {
  args: { variant: 'title', children: 'Approval needed: 104 lines of agent rules and scripts' },
  globals: { theme: 'light', viewport: { value: 'phone' } },
  play: async ({ canvas }) => {
    const title = canvas.getByRole('heading', { level: 1 });

    await expect(getComputedStyle(title).fontSize).toBe('24px');
  },
};

export const NarrowTitleDark: Story = {
  ...NarrowTitleLight,
  globals: { theme: 'dark', viewport: { value: 'phone' } },
};

export const HeadingWithAnotherLook: Story = {
  args: { as: 'h2', variant: 'cardTitle', children: 'The agent asks about A2' },
  play: async ({ canvas }) => {
    const heading = canvas.getByRole('heading', { level: 2 });

    await expect(getComputedStyle(heading).fontSize).toBe('16px');
  },
};

export const UkrainianLight: Story = {
  globals: { theme: 'light' },
  render: () => (
    <div lang="uk">
      <Typography variant="text">{UKRAINIAN_TEXT}</Typography>
      <Typography variant="cardTitle">{UKRAINIAN_TEXT}</Typography>
      <Typography variant="code">{UKRAINIAN_TEXT}</Typography>
    </div>
  ),
  play: async () => {
    const declaredFileList = getDeclaredFontFileList();

    await expect(declaredFileList).toHaveLength(FONT_FILE_LIST.length);
    await expect(new Set(declaredFileList)).toEqual(new Set(FONT_FILE_LIST));
    await waitFor(async () => {
      await expect(getPlexFaceList().map(({ status }) => status)).toEqual(
        FONT_FILE_LIST.map(() => 'loaded'),
      );
    });
  },
};

export const UkrainianDark: Story = { ...UkrainianLight, globals: { theme: 'dark' } };
