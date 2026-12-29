import type { Meta, StoryObj } from '@storybook/react-vite';
import type { FC, PropsWithChildren } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { expect, waitFor, within } from 'storybook/test';
import { IntlProvider } from 'use-intl';
import { EN, UK } from 'virtual:feature-messages';

import { RemovalAlert } from '@docket/features/src/repository-manage/ui/RemovalAlert';
import { RemovalControl } from '@docket/features/src/repository-manage/ui/RemovalControl';
import type { RepositoryAddingProps } from '@docket/features/src/repository-manage/ui/RepositoryAdding';
import { RepositoryAdding } from '@docket/features/src/repository-manage/ui/RepositoryAdding';
import type { UseRemovalOptions } from '@docket/features/src/repository-manage/ui/use-removal';
import { useRemoval } from '@docket/features/src/repository-manage/ui/use-removal';

interface PageProps {
  backendApi: UseRemovalOptions['backendApi'] & RepositoryAddingProps['backendApi'];
}

const REPOSITORY = { owner: 'owner', name: 'supertool' };
const REPOSITORY_NAME = 'owner/supertool';
const NAME_ID = 'repository';
const MIN_TOUCH_HEIGHT = 44;
const MESSAGES_BY_LOCALE = { en: EN, uk: UK };

/** One entry of the list and the field below it: what a surface puts together. */
const Page: FC<PageProps> = ({ backendApi }) => {
  const removal = useRemoval({ backendApi, repository: REPOSITORY });

  return (
    <main style={{ padding: 'var(--space-16)', display: 'grid', gap: 'var(--space-32)' }}>
      <div>
        <p id={NAME_ID}>{REPOSITORY_NAME}</p>
        <RemovalControl removal={removal} repositoryNameId={NAME_ID} />
        {removal.failure && <RemovalAlert failure={removal.failure} repository={REPOSITORY} />}
      </div>
      <RepositoryAdding backendApi={backendApi} repositoryList={[REPOSITORY]} />
    </main>
  );
};

interface TextsProps extends PropsWithChildren {
  locale: keyof typeof MESSAGES_BY_LOCALE;
}

const Texts: FC<TextsProps> = ({ locale, children }) => (
  <IntlProvider locale={locale} messages={MESSAGES_BY_LOCALE[locale]} timeZone="Europe/Kyiv">
    {children}
  </IntlProvider>
);

const neverAnswer = async (): Promise<never> => new Promise(() => undefined);

const breakConnection = async (): Promise<never> => {
  throw new Error('no answer');
};

const meta = {
  title: 'Features/RepositoryManage',
  component: Page,
  parameters: { layout: 'fullscreen' },
  args: { backendApi: { addRepository: neverAnswer, removeRepository: neverAnswer } },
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
const WIDE_DARK = { theme: 'dark', viewport: { value: 'wide' } };
const PHONE_LIGHT = { theme: 'light', viewport: { value: 'phone' } };
const PHONE_DARK = { theme: 'dark', viewport: { value: 'phone' } };
const ADD_NAME = /^(?:Add|Додати)$/u;
const REMOVE_NAME = /^(?:Remove|Прибрати)$/u;
const REMOVE_ENTRY_NAME = /^(?:Remove|Прибрати) owner\/supertool$/u;

const expectLayout = async (canvasElement: HTMLElement): Promise<void> => {
  await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);

  const heightList = [...canvasElement.querySelectorAll('button, input')].map(
    (control) => control.getBoundingClientRect().height,
  );

  if (globalThis.matchMedia('(max-width: 600px)').matches) {
    await expect(Math.min(...heightList)).toBeGreaterThanOrEqual(MIN_TOUCH_HEIGHT);
  }
};

const addDemo = async ({ canvas, userEvent }: Context): Promise<void> => {
  await userEvent.type(canvas.getByRole('textbox'), 'owner/demo{Enter}');
};

const openDialog = async ({ canvas, userEvent }: Context): Promise<ReturnType<typeof within>> => {
  await userEvent.click(canvas.getByRole('button', { name: REMOVE_ENTRY_NAME }));

  return within(canvas.getByRole('dialog'));
};

const playAtRest: Play = async ({ canvas, canvasElement }) => {
  await expect(canvas.getByRole('textbox')).toHaveAccessibleDescription(/afk\.config\.json/u);
  await expect(canvas.getByRole('button', { name: ADD_NAME })).toBeVisible();
  await expectLayout(canvasElement);
};

export const AtRestWideLight: Story = { globals: WIDE_LIGHT, play: playAtRest };
export const AtRestWideDark: Story = { globals: WIDE_DARK, play: playAtRest };
export const AtRestPhoneLight: Story = { globals: PHONE_LIGHT, play: playAtRest };
export const AtRestPhoneDark: Story = { globals: PHONE_DARK, play: playAtRest };

const playReading: Play = async (context) => {
  const { canvas, canvasElement } = context;
  await addDemo(context);
  await expect(await canvas.findByRole('status')).toHaveTextContent('owner/demo');
  await expect(canvas.getByRole('textbox')).toHaveAttribute('readonly');
  await expect(canvas.getByRole('textbox')).toHaveFocus();
  await expectLayout(canvasElement);
};

export const ReadingWideLight: Story = { globals: WIDE_LIGHT, play: playReading };
export const ReadingWideDark: Story = { globals: WIDE_DARK, play: playReading };
export const ReadingPhoneLight: Story = { globals: PHONE_LIGHT, play: playReading };
export const ReadingPhoneDark: Story = { globals: PHONE_DARK, play: playReading };

const NOT_KNOWN: Pick<Story, 'args' | 'parameters' | 'play'> = {
  parameters: { locale: 'uk' },
  args: { backendApi: { addRepository: breakConnection, removeRepository: neverAnswer } },
  play: async (context) => {
    const { canvas, canvasElement } = context;
    await addDemo(context);
    await expect(await canvas.findByRole('alert')).toHaveTextContent('Невідомо, чи додано');
    await expect(canvas.getByRole('textbox')).toHaveAccessibleDescription(/Невідомо, чи додано/u);
    await expectLayout(canvasElement);
  },
};

export const LongestReasonWideLight: Story = { ...NOT_KNOWN, globals: WIDE_LIGHT };
export const LongestReasonWideDark: Story = { ...NOT_KNOWN, globals: WIDE_DARK };
export const LongestReasonPhoneLight: Story = { ...NOT_KNOWN, globals: PHONE_LIGHT };
export const LongestReasonPhoneDark: Story = { ...NOT_KNOWN, globals: PHONE_DARK };

const playDialog: Play = async (context) => {
  const dialog = await openDialog(context);
  await expect(dialog.getByRole('button', { name: REMOVE_NAME })).toHaveFocus();
  await expectLayout(context.canvasElement);
};

export const DialogWideLight: Story = { globals: WIDE_LIGHT, play: playDialog };
export const DialogWideDark: Story = { globals: WIDE_DARK, play: playDialog };
export const DialogPhoneLight: Story = { globals: PHONE_LIGHT, play: playDialog };
export const DialogPhoneDark: Story = { globals: PHONE_DARK, play: playDialog };

export const DialogCancelled: Story = {
  globals: WIDE_LIGHT,
  play: async (context) => {
    const { canvas, userEvent } = context;
    const dialog = await openDialog(context);
    await userEvent.click(dialog.getByRole('button', { name: 'Cancel' }));

    await waitFor(async () => expect(canvas.queryByRole('dialog')).not.toBeInTheDocument());
    await expect(canvas.getByRole('button', { name: REMOVE_ENTRY_NAME })).toHaveFocus();
  },
};

const REMOVAL_FAILED: Pick<Story, 'args' | 'play'> = {
  args: { backendApi: { addRepository: neverAnswer, removeRepository: breakConnection } },
  play: async (context) => {
    const { canvas, canvasElement, userEvent } = context;
    const dialog = await openDialog(context);
    await userEvent.click(dialog.getByRole('button', { name: REMOVE_NAME }));
    await expect(await canvas.findByRole('alert')).toHaveTextContent(
      'It is not known whether owner/supertool is removed.',
    );
    await expect(canvas.getByRole('button', { name: REMOVE_ENTRY_NAME })).toHaveFocus();
    await expectLayout(canvasElement);
  },
};

export const RemovalFailedWideLight: Story = { ...REMOVAL_FAILED, globals: WIDE_LIGHT };
export const RemovalFailedWideDark: Story = { ...REMOVAL_FAILED, globals: WIDE_DARK };
export const RemovalFailedPhoneLight: Story = { ...REMOVAL_FAILED, globals: PHONE_LIGHT };
export const RemovalFailedPhoneDark: Story = { ...REMOVAL_FAILED, globals: PHONE_DARK };
