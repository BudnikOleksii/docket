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
const TWO_LINES = 2;

const meta = {
  title: 'UI/DiffFile',
  component: DiffFile,
  args: {
    path: 'scripts/afk/requirements.mjs',
    addedCount: 1,
    deletedCount: 1,
    diff: `@@ -28,3 +28,3 @@ const KIND = 'review';\n ${UNCHANGED_TEXT}\n-${DELETED_TEXT}\n+${ADDED_TEXT}\n };`,
    language: 'en',
    renderHunkTitle: ({ firstLine, context }) => `Line ${firstLine}: ${context}`,
    children: <Typography variant="text">{NO_DIFF}</Typography>,
  },
} satisfies Meta<typeof DiffFile>;

export default meta;

type Story = StoryObj<typeof meta>;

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
  args: { diff: `@@ -0,0 +1 @@ ${LONG_TEXT}\n+${LONG_TEXT}`, path: LONG_TEXT },
  decorators: [
    (Story) => (
      <div style={{ width: CONTAINER_WIDTH }}>
        <Story />
      </div>
    ),
  ],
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
