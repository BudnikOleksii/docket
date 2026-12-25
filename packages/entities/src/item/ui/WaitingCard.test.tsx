import type { ComponentProps, FC } from 'react';

import { cleanup, render, screen } from '@testing-library/react';
import { IntlProvider } from 'use-intl';
import { describe, expect, it } from 'vitest';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import type { LocaleCode } from '@docket/config/src/i18n/locales';
import type { WaitingItemDto } from '@docket/core/src/api-contract/types.gen';

import type { ItemLinkProps } from './item-link-props';

import { readMessages } from '../../../test/read-messages';
import { WaitingCard } from './WaitingCard';

type Reason = WaitingItemDto['reason'];
type ApprovalReason = Extract<Reason, { code: 'APPROVAL_NEEDED' }>;

const TITLE = 'The import screen reads well on a phone';
const SENTENCE = 'This story waits for `A2`.';
const HTML_TEXT = '<img src=x onerror=alert(1)>';
const WAITING_TIME = '20 min';
const ISSUE_URL = 'https://github.com/owner/supertool/issues/230';
const PULL_REQUEST_URL = 'https://github.com/owner/supertool/pull/230';
const PAGE_PATH = '/owner/supertool/230';

const prepareStopped = (itemIdList: string[], reportSentence: string | null = null): Reason => ({
  code: 'AGENT_STOPPED',
  itemIdList,
  reportSentence,
});

const prepareApproval = (overrides: Partial<ApprovalReason> = {}): Reason => ({
  code: 'APPROVAL_NEEDED',
  riskyLineCount: 104,
  riskyKindList: ['AGENT_RULES', 'DATABASE_MIGRATION'],
  riskyDirectoryList: ['.github/workflows'],
  ...overrides,
});

const prepareItem = (overrides: Partial<WaitingItemDto> = {}): WaitingItemDto => ({
  repository: { owner: 'owner', name: 'supertool' },
  number: 230,
  title: TITLE,
  url: ISSUE_URL,
  waitingSince: '2026-12-24T12:41:38Z',
  reason: prepareStopped(['A2'], SENTENCE),
  ...overrides,
});

const ItemLink: FC<ItemLinkProps> = ({ repository: { owner, name }, number, children }) => (
  <a href={`/${owner}/${name}/${number}`}>{children}</a>
);

interface RenderCardOptions extends Partial<ComponentProps<typeof WaitingCard>> {
  locale?: LocaleCode;
}

const renderCard = ({ locale = 'en', ...props }: RenderCardOptions = {}) =>
  render(
    <IntlProvider
      locale={locale}
      messages={readMessages(locale, I18N_NAMESPACE.item)}
      timeZone="Europe/Kyiv"
    >
      <WaitingCard
        ItemLink={ItemLink}
        isRepositoryShown={false}
        item={prepareItem()}
        waitingTime={WAITING_TIME}
        {...props}
      />
    </IntlProvider>,
  );

describe('WaitingCard', () => {
  it('shows the reason as a link to GitHub, the title, the sentence in quotes and the time', () => {
    renderCard();

    expect(
      screen.getByRole('link', { name: 'The agent stopped: A2 differs from the story' }),
    ).toHaveAttribute('href', ISSUE_URL);
    expect(screen.getByText('#230')).toBeVisible();
    expect(screen.getByRole('paragraph')).toHaveTextContent(`${TITLE} · “${SENTENCE}”`);
    expect(screen.getByText(WAITING_TIME)).toBeVisible();
  });

  it('shows only the title when there is no sentence', () => {
    renderCard({ item: prepareItem({ reason: prepareStopped([]) }) });

    expect(screen.getByRole('paragraph').textContent).toBe(TITLE);
  });

  it.each<{ reason: Reason; en: string; uk: string }>([
    {
      reason: prepareApproval(),
      en: 'Approval needed: 104 lines of agent rules and scripts, database migration, .github/workflows',
      uk: 'Потрібне схвалення: 104 рядки правил і скриптів агентів, міграції бази даних, .github/workflows',
    },
    {
      reason: prepareApproval({ riskyLineCount: 1, riskyDirectoryList: [] }),
      en: 'Approval needed: 1 line of agent rules and scripts, database migration',
      uk: 'Потрібне схвалення: 1 рядок правил і скриптів агентів, міграції бази даних',
    },
    {
      reason: prepareApproval({ riskyLineCount: 5, riskyKindList: [] }),
      en: 'Approval needed: 5 lines of .github/workflows',
      uk: 'Потрібне схвалення: 5 рядків .github/workflows',
    },
    {
      reason: { code: 'DEVIATION_TO_ACCEPT', itemIdList: ['B2', 'B3'] },
      en: 'Deviation to accept: B2, B3',
      uk: 'Відхилення, яке треба прийняти: B2, B3',
    },
    {
      reason: { code: 'DEVIATION_TO_ACCEPT', itemIdList: [] },
      en: 'Deviation to accept',
      uk: 'Відхилення, яке треба прийняти',
    },
    { reason: prepareStopped([]), en: 'The agent stopped', uk: 'Агент зупинився' },
    {
      reason: prepareStopped(['A2']),
      en: 'The agent stopped: A2 differs from the story',
      uk: 'Агент зупинився: A2 відрізняється від story',
    },
    {
      reason: prepareStopped(['A2', 'B1']),
      en: 'The agent stopped: A2, B1 differ from the story',
      uk: 'Агент зупинився: A2, B1 відрізняються від story',
    },
    {
      reason: { code: 'QUESTION_TO_ANSWER' },
      en: 'Question to answer',
      uk: 'Питання чекає на твою відповідь',
    },
  ])('has the title "$en" and "$uk"', ({ reason, en, uk }) => {
    const item = prepareItem({ reason });
    renderCard({ item });

    expect(screen.getByRole('link').textContent).toBe(en);
    cleanup();

    renderCard({ item, locale: 'uk' });
    expect(screen.getByRole('link').textContent).toBe(uk);
  });

  it.each<{ kind: string; reason: Reason; url: string; href: string }>([
    { kind: 'pull request', reason: prepareApproval(), url: PULL_REQUEST_URL, href: PAGE_PATH },
    {
      kind: 'pull request',
      reason: { code: 'DEVIATION_TO_ACCEPT', itemIdList: [] },
      url: PULL_REQUEST_URL,
      href: PAGE_PATH,
    },
    { kind: 'pull request', reason: prepareStopped([]), url: PULL_REQUEST_URL, href: PAGE_PATH },
    {
      kind: 'pull request',
      reason: { code: 'QUESTION_TO_ANSWER' },
      url: PULL_REQUEST_URL,
      href: PULL_REQUEST_URL,
    },
    { kind: 'issue', reason: prepareStopped([]), url: ISSUE_URL, href: ISSUE_URL },
    { kind: 'issue', reason: { code: 'QUESTION_TO_ANSWER' }, url: ISSUE_URL, href: ISSUE_URL },
  ])('of a $kind with the reason $reason.code leads to $href', ({ reason, url, href }) => {
    renderCard({ item: prepareItem({ reason, url }) });

    expect(screen.getByRole('link')).toHaveAttribute('href', href);
  });

  it('puts the name of the repository before the number when it is asked to', () => {
    renderCard({
      isRepositoryShown: true,
      item: prepareItem({ number: 12, repository: { owner: 'owner', name: 'docket' } }),
    });

    expect(screen.getByText('docket #12')).toBeVisible();
  });

  it('shows HTML of GitHub as text and marks it as English, and only that', () => {
    const { container } = renderCard({
      locale: 'uk',
      item: prepareItem({ title: HTML_TEXT, reason: prepareStopped(['A2'], HTML_TEXT) }),
    });

    expect(screen.getByText(HTML_TEXT)).toHaveAttribute('lang', 'en');
    expect(screen.getByText(`“${HTML_TEXT}”`)).toHaveAttribute('lang', 'en');
    expect(container.querySelector('img')).toBeNull();
    expect(screen.getByRole('link').closest('[lang]')).toBeNull();
  });

  it('marks the directories as English', () => {
    renderCard({ locale: 'uk', item: prepareItem({ reason: prepareApproval() }) });

    expect(screen.getByText('.github/workflows')).toHaveAttribute('lang', 'en');
  });
});
