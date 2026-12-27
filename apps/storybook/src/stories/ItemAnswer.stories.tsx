import type { Meta, StoryObj } from '@storybook/react-vite';
import type { ComponentProps, FC, PropsWithChildren } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { expect, fn, within } from 'storybook/test';
import { IntlProvider } from 'use-intl';
import { EN, UK } from 'virtual:feature-messages';

import { AnsweredMessage } from '@docket/features/src/item-answer/ui/AnsweredMessage';
import { ItemAnswer } from '@docket/features/src/item-answer/ui/ItemAnswer';
import type { UseAnswerOptions } from '@docket/features/src/item-answer/ui/use-answer';
import { useAnswer } from '@docket/features/src/item-answer/ui/use-answer';
import { ItemApproval } from '@docket/features/src/item-approve/ui/ItemApproval';

type Answer = NonNullable<UseAnswerOptions['answer']>;
type Issue = Extract<Answer, { state: 'OPEN_ISSUE' }>;
type PullRequest = Extract<Answer, { state: 'OPEN' }>;
type CommentOnItem = UseAnswerOptions['backendApi']['commentOnItem'];
type Refusal = Extract<Awaited<ReturnType<CommentOnItem>>, { code: string }>;

const LINE_LIST = [...Array.from({ length: 40 }).keys()].map((index) => `Line ${index}`);
const HALF = 2;
const MIN_TOUCH_SIZE = 44;
const MAX_GAP = 16;
const TEXT = 'Yes, take the shorter one.';
const MESSAGES_BY_LOCALE = { en: EN, uk: UK };

const REPOSITORY: Issue['repository'] = {
  owner: 'owner',
  name: 'supertool',
  readAt: '2026-12-24T13:00:00Z',
  failure: null,
};

const ISSUE: Issue = {
  state: 'OPEN_ISSUE',
  repository: REPOSITORY,
  number: 230,
  title: 'The import screen reads well on a phone',
  url: 'https://github.com/owner/supertool/issues/230',
  reason: { code: 'AGENT_STOPPED', itemIdList: ['A2'], reportSentence: null },
  waitingSince: '2026-12-24T12:41:38Z',
  pullRequest: null,
  deviationList: [],
  agentComment: null,
};

const PULL_REQUEST: PullRequest = {
  state: 'OPEN',
  repository: REPOSITORY,
  number: 229,
  title: 'fix(afk): carry out the comments',
  url: 'https://github.com/owner/supertool/pull/229',
  headSha: '0bf46d3116ff4eeddbb121e3c4e491e8f0200156',
  headReview: { state: 'PASSED', createdAt: '2026-12-24T12:17:17Z' },
  storyReview: { state: 'NO_STORY', url: null, itemList: [] },
  fileCount: 3,
  lineCount: 24,
  reason: {
    code: 'APPROVAL_NEEDED',
    riskyLineCount: 1,
    riskyKindList: ['AGENT_RULES'],
    riskyDirectoryList: [],
  },
  riskyFileList: [],
  agentComment: null,
};

/** The comment is posted and the label is still there. */
const LABEL_STAYS: Refusal = {
  code: 'GITHUB_FAILED',
  commentState: 'POSTED',
  labelState: 'SET',
  gitHubFailureCode: 'ACCESS_DENIED',
};

const NOT_POSTED: Refusal = { ...LABEL_STAYS, commentState: 'NOT_POSTED' };

const failWithoutAnswer: CommentOnItem = async () => {
  throw new Error('no answer');
};

/** The typed text of the one item of a story. The route of the app has the real one. */
const prepareDrafts = (): UseAnswerOptions['drafts'] => {
  const listenerSet = new Set<() => void>();
  let storedText = '';
  const setText = (text: string): void => {
    storedText = text;
    for (const listener of listenerSet) {
      listener();
    }
  };

  return {
    get: () => storedText,
    set: (_address, text) => {
      setText(text);
    },
    remove: () => {
      setText('');
    },
    subscribe: (onChange) => {
      listenerSet.add(onChange);

      return () => {
        listenerSet.delete(onChange);
      };
    },
  };
};

interface TextsProps extends PropsWithChildren {
  locale: keyof typeof MESSAGES_BY_LOCALE;
}

const Texts: FC<TextsProps> = ({ locale, children }) => (
  <IntlProvider locale={locale} messages={MESSAGES_BY_LOCALE[locale]} timeZone="Europe/Kyiv">
    {children}
  </IntlProvider>
);

/** The panel of the page: what a surface puts together. */
const Page: FC<UseAnswerOptions> = (options) => {
  const { answer, owner, repo, number } = options;
  const openAnswer = useAnswer(options);
  const approval: ComponentProps<typeof ItemApproval> = {
    answer,
    owner,
    repo,
    number,
    backendApi: { approveItem: async () => new Promise(() => undefined) },
    onApproved: () => undefined,
    otherAction: openAnswer && <ItemAnswer answer={openAnswer} />,
  };

  return (
    <ItemApproval {...approval}>
      {LINE_LIST.map((line) => (
        <p key={line}>{line}</p>
      ))}
    </ItemApproval>
  );
};

const meta = {
  title: 'Features/ItemAnswer',
  component: Page,
  parameters: { layout: 'fullscreen' },
  args: {
    answer: ISSUE,
    owner: 'owner',
    repo: 'supertool',
    number: '230',
    drafts: prepareDrafts(),
    backendApi: { commentOnItem: async () => LABEL_STAYS },
    onAnswered: fn(),
  },
  // One for each story, so that none finds the attempt or the text of another.
  loaders: [() => ({ queryClient: new QueryClient(), drafts: prepareDrafts() })],
  render: (args, { parameters, loaded }) => (
    <Texts locale={parameters['locale'] === 'uk' ? 'uk' : 'en'}>
      <main style={{ padding: 'var(--space-16) var(--space-16) var(--space-64)' }}>
        <QueryClientProvider client={loaded['queryClient']}>
          <Page {...args} drafts={loaded['drafts']} />
        </QueryClientProvider>
      </main>
    </Texts>
  ),
} satisfies Meta<typeof Page>;

export default meta;

type Story = StoryObj<typeof meta>;
type Play = NonNullable<Story['play']>;
type Context = Play extends (context: infer PlayContext) => unknown ? PlayContext : never;

const WIDE_LIGHT = { theme: 'light', viewport: { value: 'wide' } };
const WIDE_DARK = { theme: 'dark', viewport: { value: 'wide' } };
const PHONE_LIGHT = { theme: 'light', viewport: { value: 'phone' } };
const PHONE_DARK = { theme: 'dark', viewport: { value: 'phone' } };
const SEND_NAME = /^(?:Send|Надіслати)/u;

const expectNoSidewaysScroll = async (): Promise<void> => {
  await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
};

/** In the column of a wide window. */
const send = async ({ canvas, userEvent }: Context): Promise<void> => {
  await userEvent.type(canvas.getByRole('textbox'), TEXT);
  await userEvent.click(canvas.getByRole('button', { name: SEND_NAME }));
};

/** The field, what is said about the attempt, and right below it the button. */
const expectAlertAboveSendButton = async ({ canvas }: Context): Promise<void> => {
  const field = canvas.getByRole('textbox').getBoundingClientRect();
  const alert = canvas.getByRole('alert').getBoundingClientRect();
  const button = canvas.getByRole('button', { name: SEND_NAME }).getBoundingClientRect();

  await expect(alert.top).toBeGreaterThanOrEqual(field.bottom);
  await expect(button.top).toBeGreaterThanOrEqual(alert.bottom);
  await expect(button.top - alert.bottom).toBeLessThanOrEqual(MAX_GAP);
};

/** In the dialog of a narrow one. */
const sendInDialog = async (context: Context): Promise<ReturnType<typeof within>> => {
  const { canvas, userEvent } = context;
  await userEvent.click(canvas.getByRole('button', { name: /^(?:Answer|Відповісти)$/u }));
  const dialog = within(canvas.getByRole('dialog'));
  await userEvent.type(dialog.getByRole('textbox'), TEXT);
  await userEvent.click(dialog.getByRole('button', { name: SEND_NAME }));

  return dialog;
};

export const StoppedLight: Story = {
  globals: WIDE_LIGHT,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('textbox', { name: 'Your answer' })).toBeVisible();
    await expect(canvas.getByRole('button', { name: SEND_NAME })).toBeVisible();
    await expect(canvas.queryByRole('button', { name: 'Answer' })).not.toBeInTheDocument();
    await expectNoSidewaysScroll();
  },
};

export const StoppedDark: Story = { ...StoppedLight, globals: WIDE_DARK };

export const StoppedOnPhoneLight: Story = {
  globals: PHONE_LIGHT,
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('textbox')).not.toBeInTheDocument();
    await expect(canvas.getByRole('button', { name: 'Answer' })).toBeVisible();
    await expectNoSidewaysScroll();
  },
};

export const StoppedOnPhoneDark: Story = { ...StoppedOnPhoneLight, globals: PHONE_DARK };

export const QuestionLight: Story = {
  args: { answer: { ...ISSUE, reason: { code: 'QUESTION_TO_ANSWER' } } },
  globals: WIDE_LIGHT,
};

export const QuestionDark: Story = { ...QuestionLight, globals: WIDE_DARK };

export const PullRequestLight: Story = {
  args: { answer: PULL_REQUEST, number: '229' },
  globals: WIDE_LIGHT,
  play: async ({ canvas }) => {
    const approve = canvas.getByRole('button', { name: /^Approve/u }).getBoundingClientRect();
    const field = canvas.getByRole('textbox', { name: 'Your comment' }).getBoundingClientRect();

    await expect(field.top).toBeGreaterThan(approve.bottom);
    await expectNoSidewaysScroll();
  },
};

export const PullRequestDark: Story = { ...PullRequestLight, globals: WIDE_DARK };

export const PullRequestOnPhoneLight: Story = {
  args: { answer: PULL_REQUEST, number: '229' },
  parameters: { locale: 'uk' },
  globals: PHONE_LIGHT,
  play: async ({ canvas }) => {
    const approve = canvas.getByRole('button', { name: 'Схвалити коміт 0bf46d3' });
    const comment = canvas.getByRole('button', { name: 'Прокоментувати' });
    const [approveBox, commentBox] = [approve, comment].map((button) =>
      button.getBoundingClientRect(),
    );

    await expect(approveBox?.height).toBeGreaterThanOrEqual(MIN_TOUCH_SIZE);
    await expect(commentBox?.height).toBeGreaterThanOrEqual(MIN_TOUCH_SIZE);
    await expect(commentBox?.top).toBe(approveBox?.top);
    await expectNoSidewaysScroll();
  },
};

export const PullRequestOnPhoneDark: Story = { ...PullRequestOnPhoneLight, globals: PHONE_DARK };

export const RunningLight: Story = {
  args: { backendApi: { commentOnItem: async () => new Promise(() => undefined) } },
  globals: WIDE_LIGHT,
  play: async (context) => {
    await send(context);
    const button = await context.canvas.findByRole('button', { name: 'Sending…' });

    await expect(button).toHaveFocus();
    await expect(button).toHaveAttribute('aria-disabled', 'true');
  },
};

export const RunningDark: Story = { ...RunningLight, globals: WIDE_DARK };

export const LabelStaysLight: Story = {
  globals: WIDE_LIGHT,
  play: async (context) => {
    await send(context);

    await expect(await context.canvas.findByRole('alert')).toHaveTextContent(
      'Your comment is posted. The label that stops the agent is still there.',
    );
    await expect(context.canvas.getByRole('button', { name: 'Try again' })).toBeVisible();
    await expect(context.canvas.getByRole('textbox')).toHaveValue('');
    await expectAlertAboveSendButton(context);
    await expectNoSidewaysScroll();
  },
};

export const LabelStaysDark: Story = { ...LabelStaysLight, globals: WIDE_DARK };

export const NotPostedLight: Story = {
  args: { backendApi: { commentOnItem: async () => NOT_POSTED } },
  globals: WIDE_LIGHT,
  play: async (context) => {
    await send(context);

    await expect(await context.canvas.findByRole('alert')).toHaveTextContent(
      'Your comment is not posted.',
    );
    await expect(context.canvas.getByRole('textbox')).toHaveValue(TEXT);
    await expectAlertAboveSendButton(context);
  },
};

export const NotPostedDark: Story = { ...NotPostedLight, globals: WIDE_DARK };

export const NotKnownLight: Story = {
  args: { backendApi: { commentOnItem: failWithoutAnswer } },
  globals: WIDE_LIGHT,
  play: async (context) => {
    await send(context);

    await expect(
      await context.canvas.findByRole('link', { name: 'Check on GitHub' }),
    ).toBeVisible();
    await expect(context.canvas.getByRole('textbox')).toHaveValue(TEXT);
  },
};

export const NotKnownDark: Story = { ...NotKnownLight, globals: WIDE_DARK };

export const DialogLight: Story = {
  globals: PHONE_LIGHT,
  play: async (context) => {
    const dialog = await sendInDialog(context);

    await expect(await dialog.findByRole('alert')).toHaveTextContent('Your comment is posted.');
    await expect(dialog.getByRole('button', { name: 'Try again' })).toBeVisible();
    await expectNoSidewaysScroll();
  },
};

export const DialogDark: Story = { ...DialogLight, globals: PHONE_DARK };

/** The most text that the bar can get. */
export const LongestMessageLight: Story = {
  parameters: { locale: 'uk' },
  args: {
    backendApi: {
      commentOnItem: async () => ({ ...LABEL_STAYS, labelState: 'NOT_KNOWN' }),
    },
  },
  globals: PHONE_LIGHT,
  play: async (context) => {
    const { canvas, userEvent } = context;
    await sendInDialog(context);
    await userEvent.click(canvas.getByRole('button', { name: 'Закрити' }));
    const opener = canvas.getByRole('button', { name: 'Відповісти' });
    const panel = opener.parentElement;

    await expect(await canvas.findByRole('alert')).toHaveTextContent(
      'Невідомо, чи знято мітку, яка зупиняє агента.',
    );
    await expect(opener).toHaveFocus();
    await expect(panel?.getBoundingClientRect().height).toBeLessThanOrEqual(
      window.innerHeight / HALF,
    );
    await expect(panel?.scrollHeight).toBe(panel?.clientHeight);
    await expectNoSidewaysScroll();
  },
};

export const LongestMessageDark: Story = { ...LongestMessageLight, globals: PHONE_DARK };

export const AnsweredLight: Story = {
  globals: WIDE_LIGHT,
  render: () => (
    <Texts locale="en">
      <AnsweredMessage isResumed number="230" repositoryName="supertool" />
    </Texts>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent(
      'Posted: supertool #230. The agent can continue.',
    );
  },
};

export const AnsweredDark: Story = { ...AnsweredLight, globals: PHONE_DARK };
