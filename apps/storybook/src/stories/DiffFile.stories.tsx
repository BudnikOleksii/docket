import type { Meta, StoryObj } from '@storybook/react-vite';

import { expect } from 'storybook/test';

import { DiffFile } from '@docket/ui/src/diff-file/DiffFile';
import { Typography } from '@docket/ui/src/typography/Typography';

const CONTAINER_WIDTH = 380;
const LONG_TEXT_LENGTH = 400;
const LONG_TEXT = 'x'.repeat(LONG_TEXT_LENGTH);
const ADDED_TEXT = "  return kind === 'review';";
const DELETED_TEXT = '  return true;';
const UNCHANGED_TEXT = 'const checkIsReview = (kind) => {';
const NO_DIFF = 'There is no diff of this file here.';
const NOT_COMPLETE = 'The diff of this file is not complete here.';
const TWO_LINES = 2;
const MARK_PATTERN = /^U\+[\dA-F]{4,6}$/u;
const NO_BORDER = 0;
const MARK_TOTAL = 8;
const FIRST_HEBREW_WORD = '\u05E9\u05DC\u05D5\u05DD';
const SECOND_HEBREW_WORD = '\u05E2\u05D5\u05DC\u05DD';
const DIRECTION_CODE = 'U+202E';
const MARK_COUNT = 100;
const LONG_MARKED_TEXT = `${LONG_TEXT}\u202E${'\u200B'.repeat(MARK_COUNT)}${LONG_TEXT}`;

const meta = {
  title: 'UI/DiffFile',
  component: DiffFile,
  args: {
    path: 'scripts/afk/requirements.mjs',
    addedCount: 1,
    deletedCount: 1,
    diff: `@@ -28,3 +28,3 @@ const KIND = 'review';\n ${UNCHANGED_TEXT}\n-${DELETED_TEXT}\n+${ADDED_TEXT}\n };`,
    language: 'en',
    renderHunkTitle: ({ firstLine, context }) => (
      <>
        Line {firstLine}: {context}
      </>
    ),
    getHiddenCharacterNote: (count, isLowerBound) =>
      `${isLowerBound ? 'At least ' : ''}${count} hidden characters`,
    notCompleteContent: <Typography variant="text">{NOT_COMPLETE}</Typography>,
    children: <Typography variant="text">{NO_DIFF}</Typography>,
  },
} satisfies Meta<typeof DiffFile>;

export default meta;

type Story = StoryObj<typeof meta>;

const narrowDecoratorList: Story['decorators'] = [
  (Story) => (
    <div style={{ width: CONTAINER_WIDTH }}>
      <Story />
    </div>
  ),
];

const COLOR_LIST_BY_THEME = {
  light: { added: 'rgb(227, 244, 231)', deleted: 'rgb(251, 230, 228)' },
  dark: { added: 'rgb(20, 41, 28)', deleted: 'rgb(51, 26, 26)' },
};
const NO_COLOR = 'rgba(0, 0, 0, 0)';

const getRowColor = (cell: HTMLElement): string | undefined => {
  const row = cell.closest('tr');

  return row === null ? undefined : getComputedStyle(row).backgroundColor;
};

// `getByText` joins white space, but the text of the line has to keep it.
const getLine = (elementList: HTMLElement[], text: string): HTMLElement => {
  const line = elementList.find(({ textContent }) => textContent === text);

  if (line === undefined) {
    throw new Error(`There is no line "${text}"`);
  }

  return line;
};

const prepareOpened = (theme: keyof typeof COLOR_LIST_BY_THEME): Story => ({
  globals: { theme },
  play: async ({ canvas }) => {
    const cellList = canvas.getAllByRole('cell');
    const { added, deleted } = COLOR_LIST_BY_THEME[theme];

    await expect(getRowColor(getLine(cellList, ADDED_TEXT))).toBe(added);
    await expect(getRowColor(getLine(cellList, DELETED_TEXT))).toBe(deleted);
    await expect(getRowColor(getLine(cellList, UNCHANGED_TEXT))).toBe(NO_COLOR);
  },
});

export const OpenedLight: Story = prepareOpened('light');

export const OpenedDark: Story = prepareOpened('dark');

export const RenamedLight: Story = {
  args: { previousPath: 'scripts/afk/story-requirements.mjs' },
  globals: { theme: 'light' },
};

export const RenamedDark: Story = { ...RenamedLight, globals: { theme: 'dark' } };

export const WithoutDiffLight: Story = {
  args: { diff: null, addedCount: 9000, deletedCount: 0 },
  globals: { theme: 'light' },
};

export const WithoutDiffDark: Story = { ...WithoutDiffLight, globals: { theme: 'dark' } };

export const LongLine: Story = {
  args: { diff: `@@ -0,0 +1 @@ ${LONG_TEXT}\n+${LONG_TEXT}`, deletedCount: 0, path: LONG_TEXT },
  decorators: narrowDecoratorList,
  play: async ({ canvas }) => {
    const table = canvas.getByRole('table');
    const line = getLine(canvas.getAllByRole('cell'), LONG_TEXT);
    const lineHeight = Number.parseFloat(getComputedStyle(line).lineHeight);

    await expect(line.getBoundingClientRect().height).toBeGreaterThanOrEqual(
      lineHeight * TWO_LINES,
    );
    await expect(table.scrollWidth).toBeLessThanOrEqual(CONTAINER_WIDTH);
    await expect(canvas.getByRole('heading').scrollWidth).toBeLessThanOrEqual(CONTAINER_WIDTH);
  },
};

const getTextRectangle = (container: HTMLElement, text: string): DOMRect => {
  const node = [...container.childNodes].find(({ textContent }) => textContent === text);

  if (node === undefined) {
    throw new Error(`There is no text "${text}"`);
  }

  const range = document.createRange();
  range.selectNode(node);

  return range.getBoundingClientRect();
};

const checkHasBorder = (mark: HTMLElement): boolean => {
  const { borderTopWidth, borderTopStyle, borderTopColor, backgroundColor } =
    getComputedStyle(mark);

  return (
    Number.parseFloat(borderTopWidth) > NO_BORDER &&
    borderTopStyle === 'solid' &&
    borderTopColor !== backgroundColor
  );
};

export const MarksLight: Story = {
  args: {
    path: 'scripts/afk/require\u200Bments.mjs',
    addedCount: 3,
    deletedCount: 1,
    diff: [
      '@@ -28,2 +28,4 @@ const check\u2066 = \u2069() => {',
      ' const isOwner = true;',
      '-  return isOwner;',
      "+  if (role !== 'user\u202E // only the owner\u2066') {",
      '+  return is\u00ADOwner;\r',
      `+${FIRST_HEBREW_WORD}\u202E${SECOND_HEBREW_WORD}`,
    ].join('\n'),
  },
  globals: { theme: 'light' },
  play: async ({ canvas }) => {
    const markList = canvas.getAllByText(MARK_PATTERN);
    const line = getLine(
      canvas.getAllByRole('cell'),
      `${FIRST_HEBREW_WORD}${DIRECTION_CODE}${SECOND_HEBREW_WORD}`,
    );
    const mark = getTextRectangle(line, DIRECTION_CODE);

    await expect(markList.length).toBe(MARK_TOTAL);
    await expect(markList.every(checkHasBorder)).toBe(true);
    await expect(getTextRectangle(line, FIRST_HEBREW_WORD).right).toBeLessThanOrEqual(mark.left);
    await expect(getTextRectangle(line, SECOND_HEBREW_WORD).left).toBeGreaterThanOrEqual(
      mark.right,
    );
  },
};

export const MarksDark: Story = { ...MarksLight, globals: { theme: 'dark' } };

export const LongMarksLight: Story = {
  args: {
    path: LONG_MARKED_TEXT,
    addedCount: 1,
    deletedCount: 0,
    diff: `@@ -0,0 +1 @@ ${LONG_MARKED_TEXT}\n+${LONG_MARKED_TEXT}`,
  },
  globals: { theme: 'light' },
  decorators: narrowDecoratorList,
  play: async ({ canvas }) => {
    await expect(canvas.getAllByText(MARK_PATTERN).every(checkHasBorder)).toBe(true);
    await expect(canvas.getByRole('table').scrollWidth).toBeLessThanOrEqual(CONTAINER_WIDTH);
    await expect(canvas.getByRole('heading').scrollWidth).toBeLessThanOrEqual(CONTAINER_WIDTH);

    await expect(
      canvas.getAllByRole('cell').every((cell) => cell.scrollWidth <= cell.clientWidth),
    ).toBe(true);
  },
};

export const LongMarksDark: Story = { ...LongMarksLight, globals: { theme: 'dark' } };

export const NotCompleteLight: Story = {
  args: { diff: `@@ -28,3 +28,3 @@\n ${UNCHANGED_TEXT}\n-${DELETED_TEXT}` },
  globals: { theme: 'light' },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(NOT_COMPLETE)).toBeVisible();
    await expect(canvas.queryByRole('row')).toBeNull();
  },
};

export const NotCompleteDark: Story = { ...NotCompleteLight, globals: { theme: 'dark' } };
