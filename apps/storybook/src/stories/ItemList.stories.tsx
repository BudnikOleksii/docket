import type { Meta, StoryObj } from '@storybook/react-vite';

import { expect } from 'storybook/test';

import { ItemList } from '@docket/ui/src/item-list/ItemList';

import { checkHasBorder, getMarkList } from './mark-checks';

const CONTAINER_WIDTH = 380;
const LONG_TEXT_LENGTH = 200;
const LONG_TEXT = 'x'.repeat(LONG_TEXT_LENGTH);
const MARKED_TEXT = 'Its text has a mark\u200B.';
const MARK_COUNT = 5;
const CLAIM = 'Claim';
const DASHED = 'dashed';
const PLACE = {
  id: '1',
  text: 'src/format-file-size.ts:8-11',
  url: 'https://github.com/owner/demo/blob/abc/src/format-file-size.ts#L8-L11',
  isInListLanguage: true,
};

const meta = {
  title: 'UI/ItemList',
  component: ItemList,
  args: {
    language: 'en',
    itemList: [
      {
        id: 'A2',
        text: 'The screen was looked at in both themes and both languages.',
        status: { label: 'Deviation', tone: 'waiting' },
        note: 'The captures are described in the pull request and not committed.',
        proofList: [],
      },
      {
        id: 'B2',
        text: 'A long file name does not share its row with the buttons.',
        status: { label: 'Missing', tone: 'bad' },
        note: 'No test shows it.',
        proofList: [PLACE],
      },
      {
        id: 'B3',
        text: 'A size and its unit stay on one line.',
        status: { label: 'Done', tone: 'good' },
        note: null,
        proofList: [PLACE, { id: '2', text: 'Shown by CI', url: null, isInListLanguage: false }],
      },
      {
        id: 'A3',
        text: 'The page has no axe violation.',
        status: { label: 'Done', tone: 'neutral' },
        note: 'Reported, not verified here.',
        claimLabel: CLAIM,
      },
    ],
  },
} satisfies Meta<typeof ItemList>;

export default meta;

type Story = StoryObj<typeof meta>;

export const ProofsAndClaimLight: Story = {
  globals: { theme: 'light' },
  play: async ({ canvas, canvasElement }) => {
    const dashedList = [...canvasElement.querySelectorAll('*')].filter(
      (element) => getComputedStyle(element).outlineStyle === DASHED,
    );

    await expect(dashedList).toEqual([canvas.getByText(CLAIM)]);
  },
};

export const ProofsAndClaimDark: Story = { ...ProofsAndClaimLight, globals: { theme: 'dark' } };

export const LongTexts: Story = {
  args: {
    itemList: [
      {
        id: 'B1',
        text: LONG_TEXT,
        status: { label: 'Not a requirement', tone: 'neutral' },
        note: LONG_TEXT,
        proofList: [
          { ...PLACE, text: LONG_TEXT },
          { id: '2', text: LONG_TEXT, url: null, isInListLanguage: true },
        ],
      },
    ],
  },
  decorators: [
    (Story) => (
      <div style={{ width: CONTAINER_WIDTH }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const [list] = canvasElement.querySelectorAll('ul');
    const right = list?.getBoundingClientRect().right;
    const rightList = [...(list?.querySelectorAll('*') ?? [])].map(
      (element) => element.getBoundingClientRect().right,
    );

    await expect(list?.getBoundingClientRect().width).toBe(CONTAINER_WIDTH);
    await expect(list?.scrollWidth).toBeLessThanOrEqual(CONTAINER_WIDTH);
    await expect(Math.max(...rightList)).toBeLessThanOrEqual(right ?? CONTAINER_WIDTH);
  },
};

export const MarksLight: Story = {
  args: {
    itemList: [
      {
        id: 'A\u200B2',
        text: MARKED_TEXT,
        status: { label: 'Done', tone: 'good' },
        note: 'A note\u200B',
        proofList: [
          { ...PLACE, text: 'src/a\u200B.ts:8-11' },
          { id: '2', text: 'see the PR\u200B body', url: null, isInListLanguage: true },
        ],
      },
    ],
  },
  globals: { theme: 'light' },
  play: async ({ canvas, canvasElement }) => {
    const markList = getMarkList(canvasElement);
    const [idMark] = markList;
    const text = canvas.getByText(/^Its text has a mark/u);

    await expect(markList).toHaveLength(MARK_COUNT);
    await expect(markList.every(checkHasBorder)).toBe(true);
    await expect(idMark?.getBoundingClientRect().right).toBeLessThanOrEqual(
      text.getBoundingClientRect().left,
    );
  },
};

export const MarksDark: Story = { ...MarksLight, globals: { theme: 'dark' } };
