import type { Meta, StoryObj } from '@storybook/react-vite';

import { expect, fn } from 'storybook/test';

import { Button } from '@docket/ui/src/button/Button';
import { Checkbox } from '@docket/ui/src/checkbox/Checkbox';
import { DecisionPanel } from '@docket/ui/src/decision-panel/DecisionPanel';
import { TopBar } from '@docket/ui/src/top-bar/TopBar';

const FIRST_LINE = 'Line 0';
const LAST_LINE = 'Line 59';
const LINE_LIST = [...Array.from({ length: 60 }).keys()].map((index) => `Line ${index}`);
const getId = (line: string): string => line.replace(' ', '-');
const EXPLANATION = 'It sets a label on GitHub.';
const PANEL_WIDTH = 320;
const HALF = 2;
const TOP = 0;

const meta = {
  title: 'UI/DecisionPanel',
  component: DecisionPanel,
  parameters: { layout: 'fullscreen' },
  args: { action: 'Approve' },
  render: () => (
    <>
      <TopBar isWide name="Docket" />
      <main
        style={{
          maxWidth: 'var(--page-width-wide)',
          margin: '0 auto',
          padding: 'var(--space-16) var(--space-16) var(--space-64)',
        }}
      >
        <DecisionPanel action={renderAction()} explanation={EXPLANATION}>
          {LINE_LIST.map((line) => (
            <p key={line} style={{ marginBlock: 'var(--space-12)' }}>
              <Checkbox isChecked={false} labelledBy={getId(line)} onChange={fn()} />
              <a href="#line" id={getId(line)} style={{ color: 'inherit' }}>
                {line}
              </a>
            </p>
          ))}
        </DecisionPanel>
      </main>
    </>
  ),
} satisfies Meta<typeof DecisionPanel>;

export default meta;

type Story = StoryObj<typeof meta>;

type Play = NonNullable<Story['play']>;
type Canvas = Play extends (context: infer Context extends { canvas: unknown }) => unknown
  ? Context['canvas']
  : never;

const renderAction = () => <Button variant="primary">Approve</Button>;

const getPanelBox = (canvas: Canvas): DOMRect => {
  const panel = canvas.getByRole('button').parentElement;

  if (panel === null) {
    throw new Error('the button has no panel');
  }

  return panel.getBoundingClientRect();
};

const scrollTo = async (top: number): Promise<void> => {
  window.scrollTo({ top, behavior: 'instant' });
  await new Promise(requestAnimationFrame);
};

const getEnd = (): number => document.documentElement.scrollHeight - window.innerHeight;

const expectNoSidewaysScroll = async (): Promise<void> => {
  await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
};

const expectColumnAt = async (canvas: Canvas, top: number): Promise<void> => {
  await scrollTo(top);
  const box = getPanelBox(canvas);
  const header = canvas.getByRole('banner').getBoundingClientRect();
  const line = canvas.getByText(FIRST_LINE).parentElement?.getBoundingClientRect();

  await expect(box.width).toBe(PANEL_WIDTH);
  await expect(box.top).toBeGreaterThanOrEqual(header.bottom);
  await expect(box.bottom).toBeLessThanOrEqual(window.innerHeight);
  await expect(box.left).toBeGreaterThanOrEqual(line?.right ?? Infinity);
};

const expectColumn: Play = async ({ canvas }) => {
  await expect(canvas.getByText(EXPLANATION)).toBeVisible();
  await expect(getEnd()).toBeGreaterThan(TOP);
  await expectColumnAt(canvas, getEnd() / HALF);
  await expectColumnAt(canvas, getEnd());
  await expectNoSidewaysScroll();
};

const expectBarAt = async (canvas: Canvas, top: number): Promise<void> => {
  await scrollTo(top);
  const box = getPanelBox(canvas);

  await expect(Math.round(box.bottom)).toBe(window.innerHeight);
  await expect(box.left).toBe(TOP);
  await expect(box.width).toBe(document.documentElement.clientWidth);
};

const expectBar: Play = async ({ canvas }) => {
  await expect(canvas.getByText(EXPLANATION)).not.toBeVisible();
  await expect(getEnd()).toBeGreaterThan(TOP);
  await expectBarAt(canvas, TOP);
  await expectBarAt(canvas, getEnd());
  await expect(canvas.getByText(LAST_LINE).getBoundingClientRect().bottom).toBeLessThanOrEqual(
    getPanelBox(canvas).top,
  );
  await expectNoSidewaysScroll();
};

export const WideLight: Story = {
  globals: { theme: 'light', viewport: { value: 'wide' } },
  play: expectColumn,
};

export const WideDark: Story = {
  ...WideLight,
  globals: { theme: 'dark', viewport: { value: 'wide' } },
};

export const Desktop: Story = {
  globals: { theme: 'light', viewport: { value: 'desktop' } },
  play: expectColumn,
};

export const BelowDesktop: Story = {
  globals: { theme: 'light', viewport: { value: 'belowDesktop' } },
  play: expectBar,
};

export const PhoneLight: Story = {
  globals: { theme: 'light', viewport: { value: 'phone' } },
  play: expectBar,
};

export const PhoneDark: Story = {
  ...PhoneLight,
  globals: { theme: 'dark', viewport: { value: 'phone' } },
};

export const FocusAboveTheBar: Story = {
  globals: { theme: 'light', viewport: { value: 'phone' } },
  play: async ({ canvas }) => {
    const checkIsBehindTheBar = (element: HTMLElement): boolean => {
      element.focus();
      const { top, bottom } = element.getBoundingClientRect();

      return top < TOP || bottom > getPanelBox(canvas).top;
    };

    await expect(LINE_LIST.filter((line) => checkIsBehindTheBar(canvas.getByText(line)))).toEqual(
      [],
    );
    window.scrollTo({ top: TOP, behavior: 'instant' });
    await expect(
      LINE_LIST.filter((name) => checkIsBehindTheBar(canvas.getByRole('checkbox', { name }))),
    ).toEqual([]);
  },
};
