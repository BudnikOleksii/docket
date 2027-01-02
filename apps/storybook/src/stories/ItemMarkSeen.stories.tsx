import type { Meta, StoryObj } from '@storybook/react-vite';
import type { ComponentProps, FC, PropsWithChildren } from 'react';

import { expect, fn } from 'storybook/test';
import { IntlProvider } from 'use-intl';
import { EN, UK } from 'virtual:feature-messages';

import { ItemMarkPanel } from '@docket/features/src/item-mark-seen/ui/ItemMarkPanel';
import { DecisionPanel } from '@docket/ui/src/decision-panel/DecisionPanel';

type Marks = ComponentProps<typeof ItemMarkPanel>['marks'];
type Question = NonNullable<Marks['row']>['questionList'][number];

const LINE_LIST = [...Array.from({ length: 40 }).keys()].map((index) => `Line ${index}`);
const TICKED_KEY = 'q1';
const MESSAGES_BY_LOCALE = { en: EN, uk: UK };

const QUESTION_LIST = ['q1', 'q2', 'q3'].map((key): Question => ({
  key,
  text: key,
  heading: null,
  isTicked: key === TICKED_KEY,
  issueNumber: null,
}));

const prepareMarks = (marks: Partial<Marks>): Marks => ({
  row: { isSeen: false, questionList: [] },
  isRunning: false,
  failure: undefined,
  alertRef: null,
  markRow: fn(),
  ...marks,
});

interface TextsProps extends PropsWithChildren {
  locale: keyof typeof MESSAGES_BY_LOCALE;
}

const Texts: FC<TextsProps> = ({ locale, children }) => (
  <IntlProvider locale={locale} messages={MESSAGES_BY_LOCALE[locale]} timeZone="Europe/Kyiv">
    {children}
  </IntlProvider>
);

const renderPanel = (props: ComponentProps<typeof ItemMarkPanel>) => <ItemMarkPanel {...props} />;

const meta = {
  title: 'Features/ItemMarkSeen',
  component: ItemMarkPanel,
  parameters: { layout: 'fullscreen' },
  args: { marks: prepareMarks({}) },
  render: (args, { parameters }) => (
    <Texts locale={parameters['locale'] === 'uk' ? 'uk' : 'en'}>
      <main style={{ padding: 'var(--space-16) var(--space-16) var(--space-64)' }}>
        <DecisionPanel action={null} otherAction={renderPanel(args)}>
          {LINE_LIST.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </DecisionPanel>
      </main>
    </Texts>
  ),
} satisfies Meta<typeof ItemMarkPanel>;

export default meta;

type Story = StoryObj<typeof meta>;

const WIDE_LIGHT = { theme: 'light', viewport: { value: 'wide' } };
const PHONE_DARK = { theme: 'dark', viewport: { value: 'phone' } };

const expectNoSidewaysScroll = async (): Promise<void> => {
  await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
};

export const ProgressLight: Story = {
  args: { marks: prepareMarks({ row: { isSeen: false, questionList: QUESTION_LIST } }) },
  globals: WIDE_LIGHT,
  play: async ({ canvas }) => {
    await expect(canvas.getByText('1 of 3 looked at')).toBeVisible();
    await expect(canvas.getByText(/The row leaves the queue/u)).toBeVisible();
    await expect(canvas.queryByRole('button')).not.toBeInTheDocument();
    await expectNoSidewaysScroll();
  },
};

export const ProgressDark: Story = {
  ...ProgressLight,
  globals: PHONE_DARK,
  play: async ({ canvas }) => {
    await expect(canvas.getByText('1 of 3 looked at')).toBeVisible();
    // Only the column has room for it.
    await expect(canvas.getByText(/The row leaves the queue/u)).not.toBeVisible();
    await expectNoSidewaysScroll();
  },
};

export const NotSeenLight: Story = {
  globals: WIDE_LIGHT,
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Seen' }));

    await expect(args.marks.markRow).toHaveBeenCalledExactlyOnceWith(true);
    await expectNoSidewaysScroll();
  },
};

export const NotSeenDark: Story = { ...NotSeenLight, globals: PHONE_DARK };

export const RunningLight: Story = {
  args: { marks: prepareMarks({ isRunning: true }) },
  globals: WIDE_LIGHT,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Seen' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  },
};

export const RunningDark: Story = { ...RunningLight, globals: PHONE_DARK };

export const SeenLight: Story = {
  args: { marks: prepareMarks({ row: { isSeen: true, questionList: [] } }) },
  globals: WIDE_LIGHT,
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Seen')).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Bring back' })).toBeVisible();
    await expectNoSidewaysScroll();
  },
};

export const SeenDark: Story = { ...SeenLight, globals: PHONE_DARK };

export const NotSavedLight: Story = {
  args: { marks: prepareMarks({ failure: { kind: 'NO_ANSWER' } }) },
  parameters: { locale: 'uk' },
  globals: { theme: 'light', viewport: { value: 'phone' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('alert')).toHaveTextContent(
      'Зміну не збережено. API не відповідає.',
    );
    await expect(canvas.getByRole('button', { name: 'Бачив' })).toBeVisible();
    await expectNoSidewaysScroll();
  },
};

export const NotSavedDark: Story = { ...NotSavedLight, globals: PHONE_DARK };
