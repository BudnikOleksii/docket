import type { Meta, StoryObj } from '@storybook/react-vite';
import type { FC, PropsWithChildren } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useRef } from 'react';
import { expect, waitFor, within } from 'storybook/test';
import { IntlProvider } from 'use-intl';
import { EN, UK } from 'virtual:feature-messages';

import { IssueControl } from '@docket/features/src/issue-create/ui/IssueControl';
import { IssueDialog } from '@docket/features/src/issue-create/ui/IssueDialog';
import { IssueNotice } from '@docket/features/src/issue-create/ui/IssueNotice';
import type { UseIssuesOptions } from '@docket/features/src/issue-create/ui/use-issues';
import { useIssues } from '@docket/features/src/issue-create/ui/use-issues';

type MergedAnswer = Extract<UseIssuesOptions['answer'], { state: 'MERGED' }>;
type CreateIssue = UseIssuesOptions['backendApi']['createIssue'];
type Refusal = Exclude<Awaited<ReturnType<CreateIssue>>, number>;
type PageProps = Omit<UseIssuesOptions, 'mainRef'>;

const TOO_LONG_LENGTH = 300;
const TITLE = 'Say who reads the marker';
const LONG_TITLE = 'a'.repeat(TOO_LONG_LENGTH);
const MARKED_TEXT = '<!-- afk:decision -->';
const LINK_NAME = 'Issue #232';
const MIN_TOUCH_SIZE = 44;
const SHA = '4bf46d3116ff4eeddbb121e3c4e491e8f0200156';
const MESSAGES_BY_LOCALE = { en: EN, uk: UK };

const ANSWER: MergedAnswer = {
  state: 'MERGED',
  repository: {
    owner: 'owner',
    name: 'supertool',
    readAt: '2026-12-24T13:00:00Z',
    failure: null,
  },
  number: 196,
  title: 'feat(afk): carry out the comments',
  url: 'https://github.com/owner/supertool/pull/196',
  headSha: SHA,
  headReview: null,
  storyReview: { state: 'NO_STORY', url: null, itemList: [] },
  fileCount: 3,
  mergedAt: '2026-12-23T12:00:00Z',
  mergeCommitSha: SHA,
  lineCount: 24,
  reasonList: [
    {
      code: 'QUESTION_NOT_ANSWERED',
      questionCount: 1,
      tickedCount: 0,
      firstQuestion: 'Who reads the marker?',
    },
  ],
  questionList: [
    {
      key: 'q1',
      text: 'Who reads the marker of the comment that the agent writes at the end of a round?',
      heading: null,
      isTicked: false,
      issueNumber: null,
    },
  ],
  changedSpecList: [],
  isSeen: false,
  issueNumber: null,
};

const WITH_ISSUE: MergedAnswer = {
  ...ANSWER,
  questionList: ANSWER.questionList.map((question) => ({
    ...question,
    isTicked: true,
    issueNumber: 232,
  })),
};

const NOT_CREATED: Refusal = {
  code: 'GITHUB_FAILED',
  issueState: 'NOT_CREATED',
  issueNumber: null,
  gitHubFailureCode: 'TOKEN_REFUSED',
};

const NOT_KNOWN: Refusal = {
  code: 'GITHUB_FAILED',
  issueState: 'NOT_KNOWN',
  issueNumber: null,
  gitHubFailureCode: 'GITHUB_NOT_ANSWERING',
};

const NOT_STORED: Refusal = {
  code: 'NOT_STORED',
  issueState: 'CREATED',
  issueNumber: 232,
  gitHubFailureCode: null,
};

const neverAnswer: CreateIssue = async () => new Promise(() => undefined);

interface TextsProps extends PropsWithChildren {
  locale: keyof typeof MESSAGES_BY_LOCALE;
}

const Texts: FC<TextsProps> = ({ locale, children }) => (
  <IntlProvider locale={locale} messages={MESSAGES_BY_LOCALE[locale]} timeZone="Europe/Kyiv">
    {children}
  </IntlProvider>
);

/** One question and its dialog: what a surface puts together. */
const Page: FC<PageProps> = (options) => {
  const mainRef = useRef<HTMLElement>(null);
  const { getIssue, dialog } = useIssues({ ...options, mainRef });
  const issue = getIssue('q1');

  return (
    <main ref={mainRef} style={{ padding: 'var(--space-16)' }} tabIndex={-1}>
      <p id="q1">{ANSWER.questionList.map(({ text }) => text)}</p>
      {issue && <IssueControl issue={issue} questionId="q1" />}
      {issue && <IssueNotice issue={issue} />}
      {dialog && <IssueDialog issue={dialog} />}
    </main>
  );
};

const meta = {
  title: 'Features/IssueCreate',
  component: Page,
  parameters: { layout: 'fullscreen' },
  args: {
    answer: ANSWER,
    owner: 'owner',
    repo: 'supertool',
    number: '196',
    backendApi: { createIssue: neverAnswer },
  },
  // One for each story, so that none finds the attempt of another.
  loaders: [() => ({ queryClient: new QueryClient() })],
  render: (args, { parameters, loaded }) => (
    <Texts locale={parameters['locale'] === 'uk' ? 'uk' : 'en'}>
      <QueryClientProvider client={loaded['queryClient']}>
        <Page {...args} />
      </QueryClientProvider>
    </Texts>
  ),
} satisfies Meta<typeof Page>;

export default meta;

type Story = StoryObj<typeof meta>;
type Play = NonNullable<Story['play']>;
type Context = Play extends (context: infer PlayContext) => unknown ? PlayContext : never;

const WIDE_LIGHT = { theme: 'light', viewport: { value: 'wide' } };
const PHONE_LIGHT = { theme: 'light', viewport: { value: 'phone' } };
const PHONE_DARK = { theme: 'dark', viewport: { value: 'phone' } };
const WIDE_DARK = { theme: 'dark', viewport: { value: 'wide' } };
const TITLE_NAME = /^(?:Title|Заголовок)$/u;
const TEXT_NAME = /^(?:Text|Текст)$/u;
const CREATE_NAME = /^(?:Create|Створити) issue$/u;

const expectNoSidewaysScroll = async (): Promise<void> => {
  await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
};

const openDialog = async ({ canvas, userEvent }: Context): Promise<ReturnType<typeof within>> => {
  await userEvent.click(canvas.getByRole('button', { name: /^Issue/u }));

  return within(canvas.getByRole('dialog'));
};

const create = async (context: Context): Promise<ReturnType<typeof within>> => {
  const dialog = await openDialog(context);
  await context.userEvent.type(dialog.getByRole('textbox', { name: TITLE_NAME }), TITLE);
  await context.userEvent.click(dialog.getByRole('button', { name: CREATE_NAME }));

  return dialog;
};

export const QuestionLight: Story = {
  globals: WIDE_LIGHT,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: /^Issue Who reads/u })).toBeVisible();
    await expectNoSidewaysScroll();
  },
};

export const QuestionDark: Story = {
  globals: PHONE_DARK,
  play: async ({ canvas }) => {
    const { height, width } = canvas.getByRole('button').getBoundingClientRect();
    await expect(height).toBeGreaterThanOrEqual(MIN_TOUCH_SIZE);
    await expect(width).toBeGreaterThanOrEqual(MIN_TOUCH_SIZE);
    await expectNoSidewaysScroll();
  },
};

export const QuestionWithLinkLight: Story = {
  globals: WIDE_LIGHT,
  args: { answer: WITH_ISSUE },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: LINK_NAME })).toBeVisible();
    await expect(canvas.queryByRole('button')).not.toBeInTheDocument();
  },
};

export const QuestionWithLinkDark: Story = { ...QuestionWithLinkLight, globals: PHONE_DARK };

export const QuestionWithAlertLight: Story = {
  globals: WIDE_LIGHT,
  args: { backendApi: { createIssue: async () => NOT_KNOWN } },
  play: async (context) => {
    const { canvas, userEvent } = context;
    const dialog = await create(context);
    await dialog.findByRole('alert');
    await userEvent.click(dialog.getByRole('button', { name: 'Close' }));
    await expect(canvas.queryByRole('dialog')).not.toBeInTheDocument();
    await expect(canvas.getByRole('alert')).toHaveTextContent('GitHub does not answer.');
    await expect(canvas.getByRole('button', { name: /^Issue/u })).toHaveFocus();
    await expectNoSidewaysScroll();
  },
};

export const QuestionWithAlertDark: Story = { ...QuestionWithAlertLight, globals: PHONE_DARK };

export const DialogEmptyLight: Story = {
  globals: WIDE_LIGHT,
  play: async (context) => {
    const dialog = await openDialog(context);
    await expect(dialog.getByRole('textbox', { name: TITLE_NAME })).toHaveFocus();
    await expect(dialog.getByRole('button', { name: CREATE_NAME })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    await expectNoSidewaysScroll();
  },
};

export const DialogEmptyDark: Story = { ...DialogEmptyLight, globals: PHONE_DARK };

export const DialogWithNotesLight: Story = {
  globals: WIDE_LIGHT,
  play: async (context) => {
    const dialog = await openDialog(context);
    const title = dialog.getByRole('textbox', { name: TITLE_NAME });
    const text = dialog.getByRole('textbox', { name: TEXT_NAME });
    await context.userEvent.click(title);
    await context.userEvent.paste(LONG_TITLE);
    await context.userEvent.clear(text);
    await context.userEvent.paste(MARKED_TEXT);
    await expect(title).toBeInvalid();
    await expect(text).toBeInvalid();
    await expectNoSidewaysScroll();
  },
};

export const DialogWithNotesDark: Story = { ...DialogWithNotesLight, globals: PHONE_DARK };

export const DialogRunningLight: Story = {
  globals: WIDE_LIGHT,
  play: async (context) => {
    const dialog = await create(context);
    await expect(await dialog.findByRole('button', { name: 'Creating…' })).toHaveFocus();
    await expect(dialog.getByRole('textbox', { name: TITLE_NAME })).toHaveAttribute('readonly');
  },
};

export const DialogRunningDark: Story = { ...DialogRunningLight, globals: PHONE_DARK };

export const DialogRefusedLight: Story = {
  globals: WIDE_LIGHT,
  args: { backendApi: { createIssue: async () => NOT_CREATED } },
  play: async (context) => {
    const dialog = await create(context);
    await expect(await dialog.findByRole('alert')).toHaveTextContent('GitHub refuses the token.');
    await expect(dialog.getByRole('button', { name: CREATE_NAME })).toBeVisible();
    await expectNoSidewaysScroll();
  },
};

export const DialogRefusedDark: Story = { ...DialogRefusedLight, globals: PHONE_DARK };

export const DialogNotKnownLight: Story = {
  globals: PHONE_LIGHT,
  args: { backendApi: { createIssue: async () => NOT_KNOWN } },
  play: async (context) => {
    const dialog = await create(context);
    const alert = within(await dialog.findByRole('alert'));
    await expect(alert.getByRole('link', { name: 'Issues on GitHub' })).toBeVisible();
    await expectNoSidewaysScroll();
  },
};

export const DialogNotKnownDark: Story = { ...DialogNotKnownLight, globals: WIDE_DARK };

export const DialogNumberNotKeptLight: Story = {
  globals: PHONE_LIGHT,
  parameters: { locale: 'uk' },
  args: { backendApi: { createIssue: async () => NOT_STORED } },
  play: async (context) => {
    const dialog = await create(context);
    const alert = await dialog.findByRole('alert');
    await expect(within(alert).getByRole('link', { name: LINK_NAME })).toBeVisible();
    await expect(dialog.queryByRole('button', { name: CREATE_NAME })).not.toBeInTheDocument();
    await waitFor(async () => expect(alert.contains(document.activeElement)).toBe(true));
    await expectNoSidewaysScroll();
  },
};

export const DialogNumberNotKeptDark: Story = { ...DialogNumberNotKeptLight, globals: PHONE_DARK };
