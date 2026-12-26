import type { Meta, StoryObj } from '@storybook/react-vite';

import { expect } from 'storybook/test';

import { MarkdownLine } from '@docket/ui/src/markdown-line/MarkdownLine';
import { Typography } from '@docket/ui/src/typography/Typography';

const CONTAINER_WIDTH = 380;
const LONG_TEXT_LENGTH = 200;
const LONG_TEXT = 'x'.repeat(LONG_TEXT_LENGTH);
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
    const { right } = container.getBoundingClientRect();
    const rightList = [...container.querySelectorAll('*')].map(
      (element) => element.getBoundingClientRect().right,
    );

    await expect(container.scrollWidth).toBeLessThanOrEqual(CONTAINER_WIDTH);
    await expect(Math.max(...rightList)).toBeLessThanOrEqual(right);
  },
};

export const WithoutLinks: Story = {
  args: { isWithoutLinks: true },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('link')).toBeNull();
    await expect(canvas.getByTestId('container')).toHaveTextContent('see the story and a shot');
  },
};
