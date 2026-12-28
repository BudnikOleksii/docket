import type { Meta, StoryObj } from '@storybook/react-vite';

import { expect } from 'storybook/test';

import { MarkdownLine } from '@docket/ui/src/markdown-line/MarkdownLine';
import { Typography } from '@docket/ui/src/typography/Typography';

import {
  checkHasBorder,
  checkIsInStoredOrder,
  DIRECTION_CODE,
  FIRST_HEBREW_WORD,
  getMarkList,
  getTextRectangle,
  getWidestRight,
  SECOND_HEBREW_WORD,
} from './mark-checks';

const CONTAINER_WIDTH = 380;
const LONG_TEXT_LENGTH = 200;
const LONG_TEXT = 'x'.repeat(LONG_TEXT_LENGTH);
const WRITTEN_MARK_COUNT = 2;
const REFERENCE_MARK_COUNT = 3;
const UNDERLINE = 'underline';
const STRONG_WEIGHT = '600';

const meta = {
  title: 'UI/MarkdownLine',
  component: MarkdownLine,
  args: {
    text: '**View by category:** press *Save* or `Ctrl+S`, see [the story](https://a.example/x) and ![a shot](https://a.example/a.png)',
  },
  decorators: [
    (Story) => (
      <div data-testid="container" style={{ width: CONTAINER_WIDTH }}>
        <Typography variant="text">
          <Story />
        </Typography>
      </div>
    ),
  ],
} satisfies Meta<typeof MarkdownLine>;

export default meta;

type Story = StoryObj<typeof meta>;

export const MarksLight: Story = {
  globals: { theme: 'light' },
  play: async ({ canvas }) => {
    const strong = getComputedStyle(canvas.getByText('View by category:'));
    const code = getComputedStyle(canvas.getByText('Ctrl+S'));

    await expect(strong.fontWeight).toBe(STRONG_WEIGHT);
    await expect(code.fontFamily).toContain('IBM Plex Mono');

    const decorationList = canvas
      .getAllByRole('link')
      .map((link) => getComputedStyle(link).textDecorationLine);

    await expect(decorationList).toEqual([UNDERLINE, UNDERLINE]);
  },
};

export const MarksDark: Story = { ...MarksLight, globals: { theme: 'dark' } };

export const LongTexts: Story = {
  args: { text: `${LONG_TEXT} [${LONG_TEXT}](https://a.example/x) \`${LONG_TEXT}\`` },
  play: async ({ canvas }) => {
    const container = canvas.getByTestId('container');

    await expect(container.scrollWidth).toBeLessThanOrEqual(CONTAINER_WIDTH);
    await expect(getWidestRight(container)).toBeLessThanOrEqual(
      container.getBoundingClientRect().right,
    );
  },
};

export const WithoutLinks: Story = {
  args: { isWithoutLinks: true },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('link')).toBeNull();
    await expect(canvas.getByTestId('container')).toHaveTextContent('see the story and a shot');
  },
};

export const AsWrittenLight: Story = {
  args: {
    text: `**Form:** see [the story](https://a.example/x)\n${FIRST_HEBREW_WORD}\u202E${SECOND_HEBREW_WORD}\n${LONG_TEXT}\u200B${LONG_TEXT}`,
  },
  globals: { theme: 'light' },
  play: async ({ canvas }) => {
    const container = canvas.getByTestId('container');

    await expect(getMarkList(container)).toHaveLength(WRITTEN_MARK_COUNT);
    await expect(getMarkList(container).every(checkHasBorder)).toBe(true);
    await expect(checkIsInStoredOrder(container)).toBe(true);
    await expect(getTextRectangle(container, '**Form:**').bottom).toBeLessThanOrEqual(
      getTextRectangle(container, DIRECTION_CODE).top,
    );
    await expect(container.scrollWidth).toBeLessThanOrEqual(CONTAINER_WIDTH);
    await expect(getWidestRight(container)).toBeLessThanOrEqual(
      container.getBoundingClientRect().right,
    );
  },
};

export const AsWrittenDark: Story = { ...AsWrittenLight, globals: { theme: 'dark' } };

export const ReferencesLight: Story = {
  args: {
    text: `**Form&#x200b;:** see [the&#x202e;story](https://a.example/x) and ${LONG_TEXT}&#x200b;${LONG_TEXT}`,
  },
  globals: { theme: 'light' },
  play: async ({ canvas }) => {
    const container = canvas.getByTestId('container');

    await expect(getMarkList(container)).toHaveLength(REFERENCE_MARK_COUNT);
    await expect(getMarkList(container).every(checkHasBorder)).toBe(true);
    await expect(canvas.getByRole('link', { name: 'theU+202Estory' })).toBeVisible();
    await expect(container.scrollWidth).toBeLessThanOrEqual(CONTAINER_WIDTH);
  },
};

export const ReferencesDark: Story = { ...ReferencesLight, globals: { theme: 'dark' } };

export const TitlesLight: Story = {
  args: {
    text: [
      `See [the story](https://a.example/x "A title of ${LONG_TEXT}")`,
      '![a shot](https://a.example/a.png "The queue")',
      '[![the page](https://a.example/b.png "In the link")](https://d.example/y "Behind the link")',
    ].join(', '),
  },
  globals: { theme: 'light' },
  play: async ({ canvas }) => {
    const container = canvas.getByTestId('container');

    await expect(canvas.getAllByRole('link').map(({ textContent }) => textContent)).toEqual([
      'the story',
      'a shot',
      'the page (In the link)',
    ]);
    await expect(container).toHaveTextContent(
      `See the story (A title of ${LONG_TEXT}), a shot (The queue), the page (In the link) (Behind the link)`,
    );
    await expect(container.scrollWidth).toBeLessThanOrEqual(CONTAINER_WIDTH);
    await expect(getTextRectangle(container, LONG_TEXT).right).toBeLessThanOrEqual(
      container.getBoundingClientRect().right,
    );
  },
};

export const TitlesDark: Story = { ...TitlesLight, globals: { theme: 'dark' } };
