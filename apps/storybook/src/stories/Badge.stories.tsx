import type { Meta, StoryObj } from '@storybook/react-vite';

import { expect } from 'storybook/test';

import { Badge } from '@docket/ui/src/badge/Badge';

const TONE_LIST = [
  { tone: 'neutral', text: 'Draft' },
  { tone: 'waiting', text: '2 h 40 min' },
  { tone: 'good', text: 'Met' },
  { tone: 'bad', text: 'Not met' },
] as const;
const CLAIM_TEXT = 'Claim';
const TRANSPARENT = 'rgba(0, 0, 0, 0)';

const meta = {
  title: 'UI/Badge',
  component: Badge,
  args: { children: CLAIM_TEXT, variant: 'claim' },
} satisfies Meta<typeof Badge>;

export default meta;

type Story = StoryObj<typeof meta>;

export const TonesLight: Story = {
  globals: { theme: 'light' },
  render: () => (
    <div style={{ display: 'flex', gap: 'var(--space-8)' }}>
      {TONE_LIST.map(({ tone, text }) => (
        <Badge key={tone} tone={tone}>
          {text}
        </Badge>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const styleList = TONE_LIST.map(({ text }) => getComputedStyle(canvas.getByText(text)));
    const backgroundSet = new Set(styleList.map(({ backgroundColor }) => backgroundColor));

    await expect(backgroundSet.size).toBe(TONE_LIST.length);
    await expect(backgroundSet).not.toContain(TRANSPARENT);
    await expect(styleList.map(({ outlineStyle }) => outlineStyle)).not.toContain('dashed');
  },
};

export const TonesDark: Story = { ...TonesLight, globals: { theme: 'dark' } };

export const ClaimLight: Story = {
  globals: { theme: 'light' },
  play: async ({ canvas }) => {
    const { backgroundColor, outlineStyle } = getComputedStyle(canvas.getByText(CLAIM_TEXT));

    await expect(outlineStyle).toBe('dashed');
    await expect(backgroundColor).toBe(TRANSPARENT);
  },
};

export const ClaimDark: Story = { ...ClaimLight, globals: { theme: 'dark' } };
