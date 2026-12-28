import type { Meta, StoryObj } from '@storybook/react-vite';

import { expect, userEvent, waitFor, within } from 'storybook/test';

import { MarkdownText } from '@docket/ui/src/markdown-text/MarkdownText';

import {
  checkHasBorder,
  checkIsInStoredOrder,
  FIRST_HEBREW_WORD,
  getMarkList,
  getTextRectangle,
  getWidestRight,
  SECOND_HEBREW_WORD,
} from './mark-checks';
import { RECORDED_REPORT } from './recorded-report';

const START = 0;
const CONTAINER_WIDTH = 380;
const WRITTEN_MARK_COUNT = 2;
const REFERENCE_MARK_COUNT = 4;
const LONG_TEXT_LENGTH = 200;
const LONG_TEXT = 'x'.repeat(LONG_TEXT_LENGTH);
const NUMBERED_ITEM_COUNT = 2;
const OPTION_COUNT = 3;
const WIDE_BLOCK_COUNT = 2;
const PLACE_COUNT = 3;
const LONG_ADDRESS = `https://a.example/${LONG_TEXT}`;
const LONG_LINE = `const a = '${LONG_TEXT}';`;
const CODE_BLOCK = ['```', LONG_LINE, '```'];
const CELL_LIST = Array.from({ length: 12 }, (_cell, index) => `Column-${index}`);
const TABLE = [
  `| ${CELL_LIST.join(' | ')} |`,
  `|${'---|'.repeat(CELL_LIST.length)}`,
  `| ${CELL_LIST.join(' | ')} |`,
];
const WIDE_BLOCK_LIST = [LONG_TEXT, '', LONG_ADDRESS, '', ...CODE_BLOCK, '', ...TABLE];
const VITEST_BROWSER_KEY = '__vitest_browser__';

const EVERY_ELEMENT = [
  '# Highest heading',
  '',
  'A paragraph with **bold**, *italic*, `code` and [a link](https://a.example/x).',
  'Its second line.',
  '',
  '## Lists',
  '',
  '- A bullet',
  '  - A nested bullet',
  '    1. A nested number',
  '- An item with a block of code',
  '',
  '  ```',
  '  pnpm gates',
  '  ```',
  '',
  '3. Three',
  '4. Four',
  '',
  '### Boxes',
  '',
  '- [x] Tests',
  '- [ ] Docs, with a line that is long enough to need a second one on a narrow screen',
  '  - Guide',
  '',
  '## Blocks',
  '',
  '> A quote with **bold**',
  '>',
  '> and a second paragraph.',
  '',
  '```ts',
  'const text = "**a**";',
  '  const html = "<b>x</b>";',
  '```',
  '',
  '| Gate | Result | Seconds |',
  '|---|:-:|--:|',
  '| `lint` | **green** | 12 |',
  '| `test` | green | 140 |',
  '',
  '---',
  '',
  '<div>',
  '  HTML is text',
  '</div>',
].join('\n');

const meta = {
  title: 'UI/MarkdownText',
  component: MarkdownText,
  args: { text: EVERY_ELEMENT, startHeadingLevel: 2 },
  decorators: [
    (Story) => (
      <main data-testid="container">
        <Story />
      </main>
    ),
  ],
} satisfies Meta<typeof MarkdownText>;

export default meta;

type Story = StoryObj<typeof meta>;

const getScrollerList = (container: HTMLElement): HTMLElement[] => [
  ...container.querySelectorAll<HTMLElement>('[tabindex="0"]'),
];

const getStyle = (element: HTMLElement) => {
  const { fontSize, fontWeight, lineHeight, textAlign } = getComputedStyle(element);

  return { fontSize, fontWeight, lineHeight, textAlign };
};

export const RecordedReportLight: Story = {
  args: { text: RECORDED_REPORT },
  globals: { theme: 'light' },
  play: async ({ canvas }) => {
    const [numberedList, bulletList] = canvas.getAllByRole('list');

    await expect(numberedList?.tagName).toBe('OL');
    await expect(numberedList?.children).toHaveLength(NUMBERED_ITEM_COUNT);
    await expect(bulletList?.tagName).toBe('UL');
    await expect(bulletList?.children).toHaveLength(OPTION_COUNT);
    await expect(canvas.getByText('Options:').tagName).toBe('P');

    const [firstId] = canvas.getAllByText('A2');

    await expect(firstId?.tagName).toBe('CODE');
  },
};

export const RecordedReportDark: Story = {
  ...RecordedReportLight,
  globals: { theme: 'dark' },
};

export const EveryElementLight: Story = {
  globals: { theme: 'light' },
  play: async ({ canvas }) => {
    await expect(getStyle(canvas.getByRole('heading', { name: 'Highest heading' }))).toMatchObject({
      fontSize: '16px',
      fontWeight: '600',
    });
    await expect(getStyle(canvas.getByRole('heading', { name: 'Boxes' }))).toMatchObject({
      fontSize: '14px',
      fontWeight: '600',
    });
    await expect(getStyle(canvas.getByText('code'))).toMatchObject({ fontSize: '13.02px' });
    await expect(getStyle(canvas.getByText(/const html/u))).toMatchObject({
      fontSize: '13px',
      lineHeight: '20px',
    });
    await expect(getStyle(canvas.getByRole('cell', { name: '12' })).textAlign).toBe('right');
    await expect(canvas.getByRole('checkbox', { name: 'Tests' })).toBeChecked();
    await expect(canvas.getByRole('blockquote')).toBeVisible();
    await expect(canvas.getByRole('separator')).toBeVisible();
  },
};

export const EveryElementDark: Story = { ...EveryElementLight, globals: { theme: 'dark' } };

export const LongTexts: Story = {
  args: {
    text: [
      ...WIDE_BLOCK_LIST,
      '',
      `- ${LONG_TEXT}`,
      '',
      ...WIDE_BLOCK_LIST.map((line) => `  ${line}`),
      '',
      ...WIDE_BLOCK_LIST.map((line) => `> ${line}`),
      '',
      '230. A number of three digits',
    ].join('\n'),
  },
  globals: { viewport: { value: 'phone' } },
  play: async ({ canvas }) => {
    const container = canvas.getByTestId('container');
    const { right } = container.getBoundingClientRect();
    const scrollerList = getScrollerList(container);
    const outsideList = [...container.querySelectorAll('*')].filter(
      (element) =>
        element.getBoundingClientRect().right > right &&
        !scrollerList.some((scroller) => scroller !== element && scroller.contains(element)),
    );

    await expect(outsideList).toEqual([]);
    await expect(container.scrollWidth).toBeLessThanOrEqual(container.clientWidth);
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
    await expect(scrollerList).toHaveLength(WIDE_BLOCK_COUNT * PLACE_COUNT);
    await expect(
      scrollerList.filter(({ scrollWidth, clientWidth }) => scrollWidth <= clientWidth),
    ).toEqual([]);
  },
};

const checkScrollsByKeyboard = async (scroller: HTMLElement | null): Promise<void> => {
  await userEvent.tab();
  await expect(scroller).toHaveFocus();

  if (!(VITEST_BROWSER_KEY in globalThis)) {
    return;
  }

  const { userEvent: realUserEvent } = await import('vitest/browser');

  await realUserEvent.keyboard('{ArrowRight}');
  await waitFor(async () => {
    await expect(scroller?.scrollLeft).toBeGreaterThan(START);
  });
  await expect(document.documentElement.scrollLeft).toBe(START);
};

export const KeyboardScroll: Story = {
  args: { text: [...CODE_BLOCK, '', ...TABLE].join('\n') },
  globals: { viewport: { value: 'phone' } },
  play: async ({ canvas }) => {
    const container = canvas.getByTestId('container');
    const table = within(container).getByRole('table').parentElement;
    const codeBlock = container.querySelector('pre');

    await expect(getScrollerList(container)).toEqual([codeBlock, table]);
    await checkScrollsByKeyboard(codeBlock);
    await checkScrollsByKeyboard(table);
  },
};

const narrowDecoratorList: Story['decorators'] = [
  (Story) => (
    <div data-testid="narrow" style={{ width: CONTAINER_WIDTH }}>
      <Story />
    </div>
  ),
];

export const AsWrittenLight: Story = {
  args: {
    text: [
      '# State',
      '',
      '| Gate | Result |',
      '|---|---|',
      '| `lint` | **green** |',
      '',
      `${FIRST_HEBREW_WORD}\u202E${SECOND_HEBREW_WORD}`,
      '',
      `- ${LONG_TEXT}\u200B${LONG_TEXT}`,
    ].join('\n'),
  },
  decorators: narrowDecoratorList,
  globals: { theme: 'light' },
  play: async ({ canvas }) => {
    const container = canvas.getByTestId('narrow');

    await expect(getMarkList(container)).toHaveLength(WRITTEN_MARK_COUNT);
    await expect(getMarkList(container).every(checkHasBorder)).toBe(true);
    await expect(checkIsInStoredOrder(container)).toBe(true);
    await expect(getTextRectangle(container, '| Gate').bottom).toBeLessThanOrEqual(
      getTextRectangle(container, '| `lint`').top,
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
    text: [
      '# The&#x200b;state',
      '',
      `A **bold&#x202e;word** and ${LONG_TEXT}&#x200b;${LONG_TEXT}`,
      '',
      '| Gate | Result |',
      '|---|---|',
      '| lint | gr&#x200b;een |',
    ].join('\n'),
  },
  decorators: narrowDecoratorList,
  globals: { theme: 'light' },
  play: async ({ canvas }) => {
    const container = canvas.getByTestId('narrow');

    await expect(getMarkList(container)).toHaveLength(REFERENCE_MARK_COUNT);
    await expect(getMarkList(container).every(checkHasBorder)).toBe(true);
    await expect(canvas.getByRole('heading', { name: 'TheU+200Bstate' })).toBeVisible();
    await expect(canvas.getByRole('cell', { name: 'grU+200Been' })).toBeVisible();
    await expect(container.scrollWidth).toBeLessThanOrEqual(CONTAINER_WIDTH);
  },
};

export const ReferencesDark: Story = { ...ReferencesLight, globals: { theme: 'dark' } };

const CODE_WORDS_START = 'ts  title="a"';
const CODE_WORDS_GAP = 4;

const checkWrapsInside = async (container: HTMLElement): Promise<void> => {
  const { right } = container.getBoundingClientRect();
  const longPartList = [
    `(A title of ${LONG_TEXT})`,
    `title="a" ${LONG_TEXT}`,
    `green | ${LONG_TEXT}`,
  ];

  await expect(container.scrollWidth).toBeLessThanOrEqual(CONTAINER_WIDTH);
  await expect(
    longPartList.filter((part) => getTextRectangle(container, part).right > right),
  ).toEqual([]);
};

const checkLooksLikeCode = async (words: HTMLElement): Promise<void> => {
  const { fontFamily, fontSize } = getComputedStyle(words);

  await expect(fontFamily).toContain('IBM Plex Mono');
  await expect(fontSize).toBe('13px');
  await expect(getTextRectangle(words, 'ts  ').width).toBeGreaterThan(
    getTextRectangle(words, 'ts ').width,
  );
};

export const LeftOutPartsLight: Story = {
  args: {
    text: [
      `See [the story](https://a.example/x "A title of ${LONG_TEXT}").`,
      '',
      `\`\`\`${CODE_WORDS_START} ${LONG_TEXT}`,
      LONG_LINE,
      '```',
      '',
      '| Gate | Result |',
      '|---|---|',
      '| `lint` | **green** |',
      `| \`test\` | green | ${LONG_TEXT} |`,
    ].join('\n'),
  },
  decorators: narrowDecoratorList,
  globals: { theme: 'light' },
  play: async ({ canvas }) => {
    const container = canvas.getByTestId('narrow');
    const words = canvas.getByText(/^ts {2}title/u, { normalizer: String });

    await checkWrapsInside(container);
    await checkLooksLikeCode(words);
    await expect(container.querySelector('pre')?.getBoundingClientRect().top).toBeCloseTo(
      words.getBoundingClientRect().bottom + CODE_WORDS_GAP,
    );
    await expect(canvas.queryByRole('table')).toBeNull();
    await expect(getTextRectangle(container, '| Gate').bottom).toBeLessThanOrEqual(
      getTextRectangle(container, '| `lint`').top,
    );
  },
};

export const LeftOutPartsDark: Story = { ...LeftOutPartsLight, globals: { theme: 'dark' } };
