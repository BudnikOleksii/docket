import type { Meta, StoryObj } from '@storybook/react-vite';
import type { ComponentProps, FC, PropsWithChildren } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { expect, fn } from 'storybook/test';
import { IntlProvider } from 'use-intl';
import { EN, UK } from 'virtual:item-approve-messages';

import { ApprovedMessage } from '@docket/features/src/item-approve/ui/ApprovedMessage';
import { ItemApproval } from '@docket/features/src/item-approve/ui/ItemApproval';

type Props = ComponentProps<typeof ItemApproval>;
type PullRequest = Extract<NonNullable<Props['answer']>, { state: 'OPEN' }>;
type ApproveItem = Props['backendApi']['approveItem'];
type Refusal = Extract<Awaited<ReturnType<ApproveItem>>, { code: string }>;

const READ_SHA = '0bf46d3116ff4eeddbb121e3c4e491e8f0200156';
const NEW_SHA = '3b279fed0b6ebc22c2717bf536ba5bdfdfe17382';
const PULL_REQUEST_URL = 'https://github.com/owner/supertool/pull/229';
const LINE_LIST = [...Array.from({ length: 40 }).keys()].map((index) => `Line ${index}`);
const HALF = 2;
const MESSAGES_BY_LOCALE = { en: { itemApprove: EN }, uk: { itemApprove: UK } };

const REPOSITORY: PullRequest['repository'] = {
  owner: 'owner',
  name: 'supertool',
  readAt: '2026-12-24T13:00:00Z',
  failure: null,
};

const PULL_REQUEST: PullRequest = {
  state: 'OPEN',
  repository: REPOSITORY,
  number: 229,
  title: 'fix(afk): carry out the comments',
  url: PULL_REQUEST_URL,
  headSha: READ_SHA,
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

const REFUSAL: Refusal = {
  code: 'GITHUB_FAILED',
  headSha: READ_SHA,
  labelState: 'NOT_SET',
  gitHubFailureCode: 'GITHUB_NOT_ANSWERING',
};

const MOVED: Refusal = {
  ...REFUSAL,
  code: 'HEAD_MOVED',
  headSha: NEW_SHA,
  gitHubFailureCode: null,
};

interface TextsProps extends PropsWithChildren {
  locale: keyof typeof MESSAGES_BY_LOCALE;
}

const Texts: FC<TextsProps> = ({ locale, children }) => (
  <IntlProvider locale={locale} messages={MESSAGES_BY_LOCALE[locale]} timeZone="Europe/Kyiv">
    {children}
  </IntlProvider>
);

const meta = {
  title: 'Features/ItemApproval',
  component: ItemApproval,
  parameters: { layout: 'fullscreen' },
  args: {
    answer: PULL_REQUEST,
    owner: 'owner',
    repo: 'supertool',
    number: '229',
    backendApi: { approveItem: async () => REFUSAL },
    onApproved: fn(),
    children: LINE_LIST.map((line) => <p key={line}>{line}</p>),
  },
  // One for each story, so that none finds the approval of another.
  loaders: [() => ({ queryClient: new QueryClient() })],
  render: (args, { parameters, loaded }) => (
    <Texts locale={parameters['locale'] === 'uk' ? 'uk' : 'en'}>
      <main style={{ padding: 'var(--space-16) var(--space-16) var(--space-64)' }}>
        <QueryClientProvider client={loaded['queryClient']}>
          <ItemApproval {...args} />
        </QueryClientProvider>
      </main>
    </Texts>
  ),
} satisfies Meta<typeof ItemApproval>;

export default meta;

type Story = StoryObj<typeof meta>;
type Play = NonNullable<Story['play']>;

const WIDE_LIGHT = { theme: 'light', viewport: { value: 'wide' } };
const PHONE_DARK = { theme: 'dark', viewport: { value: 'phone' } };

const expectNoSidewaysScroll = async (): Promise<void> => {
  await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
};

const press: Play = async ({ canvas, userEvent }) => {
  await userEvent.click(canvas.getByRole('button'));
};

export const ReadyLight: Story = {
  globals: WIDE_LIGHT,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Approve commit 0bf46d3' })).toHaveAttribute(
      'aria-disabled',
      'false',
    );
    await expectNoSidewaysScroll();
  },
};

export const ReadyDark: Story = { ...ReadyLight, globals: PHONE_DARK };

export const RunningLight: Story = {
  args: { backendApi: { approveItem: async () => new Promise(() => undefined) } },
  globals: WIDE_LIGHT,
  play: async (context) => {
    await press(context);
    const button = await context.canvas.findByRole('button', {
      name: 'Approving commit 0bf46d3…',
    });

    await expect(button).toHaveFocus();
    await expect(button).toHaveAttribute('aria-disabled', 'true');
  },
};

export const RunningDark: Story = { ...RunningLight, globals: PHONE_DARK };

export const MovedHeadLight: Story = {
  args: { backendApi: { approveItem: async () => MOVED } },
  globals: WIDE_LIGHT,
  play: async (context) => {
    await press(context);

    await expect(await context.canvas.findByRole('status')).toHaveTextContent(
      'There is a new commit, 3b279fe. The page showed 0bf46d3.',
    );
    await expect(context.canvas.getByText('Wait for the review of this commit.')).toBeVisible();
    await expectNoSidewaysScroll();
  },
};

export const MovedHeadDark: Story = { ...MovedHeadLight, globals: PHONE_DARK };

export const MovedHeadLabelNotKnownLight: Story = {
  args: {
    backendApi: {
      approveItem: async () => ({
        ...MOVED,
        labelState: 'NOT_KNOWN',
        gitHubFailureCode: 'GITHUB_NOT_ANSWERING',
      }),
    },
  },
  globals: WIDE_LIGHT,
  play: async (context) => {
    await press(context);

    await expect(await context.canvas.findByRole('status')).toHaveTextContent(
      'It is not known whether the approval label is set.',
    );
    await expectNoSidewaysScroll();
  },
};

export const MovedHeadLabelNotKnownDark: Story = {
  ...MovedHeadLabelNotKnownLight,
  globals: PHONE_DARK,
};

export const RefusedLight: Story = {
  globals: WIDE_LIGHT,
  play: async (context) => {
    await press(context);

    await expect(await context.canvas.findByRole('alert')).toHaveTextContent(
      'GitHub does not answer.',
    );
    await expect(context.canvas.getByRole('button', { name: 'Try again' })).toBeVisible();
    await expectNoSidewaysScroll();
  },
};

export const RefusedDark: Story = { ...RefusedLight, globals: PHONE_DARK };

export const NotKnownLight: Story = {
  args: {
    backendApi: {
      approveItem: async () => {
        throw new Error('no answer');
      },
    },
  },
  globals: WIDE_LIGHT,
  play: async (context) => {
    await press(context);

    await expect(
      await context.canvas.findByRole('link', { name: 'Check on GitHub' }),
    ).toBeVisible();
    await expectNoSidewaysScroll();
  },
};

export const NotKnownDark: Story = { ...NotKnownLight, globals: PHONE_DARK };

export const WaitsForGitHubLight: Story = {
  args: {
    answer: {
      ...PULL_REQUEST,
      repository: {
        ...REPOSITORY,
        failure: { code: 'GITHUB_NOT_ANSWERING', since: '2026-12-24T12:57:00Z', limitEndsAt: null },
      },
    },
  },
  globals: WIDE_LIGHT,
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('button', { name: 'Approving waits for GitHub' }),
    ).toHaveAttribute('aria-disabled', 'true');
  },
};

export const WaitsForGitHubDark: Story = { ...WaitsForGitHubLight, globals: PHONE_DARK };

/** The most text that the bar can get. */
export const LongestMessageLight: Story = {
  parameters: { locale: 'uk' },
  args: {
    backendApi: {
      approveItem: async () => ({
        ...REFUSAL,
        code: 'APPROVAL_NOT_VALID',
        labelState: 'SET',
        gitHubFailureCode: 'ACCESS_DENIED',
      }),
    },
  },
  globals: { theme: 'light', viewport: { value: 'phone' } },
  play: async (context) => {
    await press(context);
    const alert = await context.canvas.findByRole('alert');
    const panel = alert.parentElement;

    await expect(alert).toHaveTextContent('Мітка не вважалася б твоїм схваленням.');
    await expect(panel?.getBoundingClientRect().height).toBeLessThanOrEqual(
      window.innerHeight / HALF,
    );
    await expect(panel?.scrollHeight).toBe(panel?.clientHeight);
    await expectNoSidewaysScroll();
  },
};

export const LongestMessageDark: Story = {
  ...LongestMessageLight,
  globals: { theme: 'dark', viewport: { value: 'phone' } },
};

export const ApprovedLight: Story = {
  globals: WIDE_LIGHT,
  render: () => (
    <Texts locale="en">
      <ApprovedMessage headSha={READ_SHA} number="229" repositoryName="supertool" />
    </Texts>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent(
      'Approved: supertool #229, commit 0bf46d3.',
    );
  },
};

export const ApprovedDark: Story = { ...ApprovedLight, globals: PHONE_DARK };
