import type { ComponentProps } from 'react';

import { render, screen } from '@testing-library/react';
import { IntlProvider } from 'use-intl';
import { describe, expect, it } from 'vitest';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import type { LocaleCode } from '@docket/config/src/i18n/locales';
import type { QueueRowDto } from '@docket/core/src/api-contract/types.gen';

import { ItemLink } from '../../../test/ItemLink';
import { readMessages } from '../../../test/read-messages';
import { QueueRow } from './QueueRow';

type Reason = QueueRowDto['reasonList'][number];

const TITLE = 'refactor(features): move the dashboard analytics';
const FIRST_QUESTION = 'Clearing one date resets only that date.';
const HTML_QUESTION = '<img src=x onerror=alert(1)> **bold**';
const EMOJI_TITLE = '\u26A0\uFE0F \u{1F469}\u200D\u{1F4BB}';
const NOTICE: Reason = { code: 'USER_CAN_NOTICE', capabilityList: ['dashboard'] };

const QUESTION_COUNT = 8;
const NOT_TICKED = 0;
const TICKED = 2;

const prepareQuestionReason = ({
  questionCount = QUESTION_COUNT,
  tickedCount = NOT_TICKED,
  firstQuestion = FIRST_QUESTION,
} = {}): Reason => ({
  code: 'QUESTION_NOT_ANSWERED',
  questionCount,
  tickedCount,
  firstQuestion,
});

const prepareRow = (overrides: Partial<QueueRowDto> = {}): QueueRowDto => ({
  repository: { owner: 'owner', name: 'supertool' },
  number: 190,
  title: TITLE,
  url: 'https://github.com/owner/supertool/pull/190',
  mergedAt: '2026-12-23T02:37:45Z',
  reasonList: [prepareQuestionReason(), NOTICE],
  ...overrides,
});

interface RenderRowOptions extends Partial<ComponentProps<typeof QueueRow>> {
  locale?: LocaleCode;
}

const renderRow = ({ locale = 'en', ...props }: RenderRowOptions = {}) =>
  render(
    <IntlProvider
      locale={locale}
      messages={readMessages(locale, I18N_NAMESPACE.item)}
      timeZone="Europe/Kyiv"
    >
      <QueueRow ItemLink={ItemLink} isRepositoryShown={false} row={prepareRow()} {...props} />
    </IntlProvider>,
  );

describe('QueueRow', () => {
  it('shows the first reason as a link to its page, then the question and the other reasons', () => {
    const { container } = renderRow();

    expect(screen.getByRole('link', { name: '8 questions to you, not answered' })).toHaveAttribute(
      'href',
      '/owner/supertool/190',
    );
    expect(screen.getByText('#190')).toBeVisible();
    expect(screen.getByRole('paragraph')).toHaveTextContent(
      `“${FIRST_QUESTION}” · A user can notice it: dashboard`,
    );
    expect(container).not.toHaveTextContent(TITLE);
  });

  it('shows the title of the pull request when no question is open', () => {
    renderRow({ row: prepareRow({ reasonList: [{ code: 'MERGED_PAST_REVIEW' }] }) });

    expect(screen.getByRole('link')).toHaveTextContent('Merged past the review');
    expect(screen.getByRole('paragraph').textContent).toBe(TITLE);
  });

  it.each<{ reason: Reason; en: string; uk: string }>([
    {
      reason: prepareQuestionReason({ questionCount: 1 }),
      en: '1 question to you, not answered',
      uk: '1 питання до тебе без відповіді',
    },
    {
      reason: { code: 'DIFFERS_FROM_STORY', itemIdList: ['A2', 'B3'] },
      en: 'Differs from the story: A2, B3',
      uk: 'Відрізняється від story: A2, B3',
    },
    {
      reason: { code: 'REVIEW_NOT_READABLE' },
      en: 'The review cannot be read',
      uk: 'Рев’ю не вдалося прочитати',
    },
    {
      reason: { code: 'MERGED_PAST_REVIEW' },
      en: 'Merged past the review',
      uk: 'Змерджено в обхід рев’ю',
    },
    {
      reason: { code: 'USER_CAN_NOTICE', capabilityList: ['categories', 'settings'] },
      en: 'A user can notice it: categories, settings',
      uk: 'Користувач це помітить: categories, settings',
    },
  ])('has the title "$en" and "$uk"', ({ reason, en, uk }) => {
    const row = prepareRow({ reasonList: [reason] });
    const { unmount } = renderRow({ row });

    expect(screen.getByRole('link').textContent).toBe(en);
    unmount();

    renderRow({ row, locale: 'uk' });
    expect(screen.getByRole('link').textContent).toBe(uk);
  });

  it.each([
    { questionCount: 1, expected: '1 питання до тебе' },
    { questionCount: 3, expected: '3 питання до тебе' },
    { questionCount: 10, expected: '10 питань до тебе' },
    { questionCount: 21, expected: '21 питання до тебе' },
  ])('counts $questionCount questions in Ukrainian', ({ questionCount, expected }) => {
    renderRow({
      locale: 'uk',
      row: prepareRow({ reasonList: [prepareQuestionReason({ questionCount })] }),
    });

    expect(screen.getByRole('link')).toHaveTextContent(expected);
  });

  it('puts the name of the repository before the number when it is asked to', () => {
    renderRow({
      isRepositoryShown: true,
      row: prepareRow({ number: 12, repository: { owner: 'owner', name: 'docket' } }),
    });

    expect(screen.getByText('docket #12')).toBeVisible();
  });

  it('marks what comes from GitHub as English, and only that', () => {
    renderRow({ locale: 'uk' });

    expect(screen.getByText(FIRST_QUESTION).closest('[lang]')).toHaveAttribute('lang', 'en');
    expect(screen.getByText('dashboard')).toHaveAttribute('lang', 'en');
    expect(screen.getByText(/Користувач це помітить/u).closest('[lang]')).toBeNull();
    expect(screen.getByRole('link').closest('[lang]')).toBeNull();
  });

  it('marks the title of the pull request as English', () => {
    renderRow({ locale: 'uk', row: prepareRow({ reasonList: [NOTICE] }) });

    expect(screen.getByText(TITLE)).toHaveAttribute('lang', 'en');
  });

  it('shows Markdown of a question in the quotes, and its HTML as text', () => {
    const { container } = renderRow({
      row: prepareRow({ reasonList: [prepareQuestionReason({ firstQuestion: HTML_QUESTION })] }),
    });

    expect(screen.getByRole('paragraph').textContent).toBe('“<img src=x onerror=alert(1)> bold”');
    expect(screen.getByText('bold').tagName).toBe('STRONG');
    expect(container.querySelector('img')).toBeNull();
  });

  it('shows Markdown and HTML of a title as text', () => {
    const title = 'fix: **bold** <b>x</b>';
    renderRow({ row: prepareRow({ title, reasonList: [NOTICE] }) });

    expect(screen.getByRole('paragraph').textContent).toBe(title);
    expect(screen.getByText(title)).toHaveAttribute('lang', 'en');
  });
});

describe('the end of a row', () => {
  it('shows how many questions are ticked in the place of the action', () => {
    renderRow({
      row: prepareRow({ reasonList: [prepareQuestionReason({ tickedCount: TICKED })] }),
      action: <button type="button">Seen</button>,
      message: 'Not saved',
    });

    expect(screen.getByText('2 / 8')).toBeVisible();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getByText('Not saved')).toBeVisible();
  });

  it('has the action and no progress without questions', () => {
    const { container } = renderRow({
      row: prepareRow({ reasonList: [NOTICE] }),
      action: <button type="button">Seen</button>,
    });

    expect(screen.getByRole('button', { name: 'Seen' })).toBeVisible();
    expect(container.textContent).not.toMatch(/\d \/ \d/u);
  });
});

describe('a hidden character in a row', () => {
  it('is a mark in the title, in the language of GitHub', () => {
    const { container } = renderRow({
      locale: 'uk',
      row: prepareRow({ title: 'a\u202Eb', reasonList: [NOTICE] }),
    });

    expect(screen.getByRole('paragraph').textContent).toBe('aU+202Eb');
    expect(screen.getByText('U+202E').closest('[lang]')).toHaveAttribute('lang', 'en');
    expect(container.textContent).not.toContain('\u202E');
  });

  it('is not a part of an emoji', () => {
    renderRow({ row: prepareRow({ title: EMOJI_TITLE, reasonList: [NOTICE] }) });

    expect(screen.getByRole('paragraph').textContent).toBe(EMOJI_TITLE);
  });

  it.each<{ reason: Reason; en: string; uk: string }>([
    {
      reason: { code: 'DIFFERS_FROM_STORY', itemIdList: ['A\u200B2', 'B3'] },
      en: 'Differs from the story: AU+200B2, B3',
      uk: 'Відрізняється від story: AU+200B2, B3',
    },
    {
      reason: { code: 'USER_CAN_NOTICE', capabilityList: ['c\u200Bd', 'settings'] },
      en: 'A user can notice it: cU+200Bd, settings',
      uk: 'Користувач це помітить: cU+200Bd, settings',
    },
  ])('is a mark in the reason "$en" and "$uk"', ({ reason, en, uk }) => {
    const row = prepareRow({ reasonList: [reason] });
    const { unmount } = renderRow({ row });

    expect(screen.getByRole('link').textContent).toBe(en);
    expect(screen.getByText('U+200B')).toBeVisible();
    unmount();

    renderRow({ row, locale: 'uk' });
    expect(screen.getByRole('link').textContent).toBe(uk);
    expect(screen.getByText('U+200B')).toBeVisible();
  });

  it('shows the question as it is written, with a mark', () => {
    renderRow({
      row: prepareRow({
        reasonList: [prepareQuestionReason({ firstQuestion: '**a\u200Bb** c' })],
      }),
    });

    expect(screen.getByRole('paragraph').textContent).toBe('“**aU+200Bb** c”');
    expect(screen.getByText('U+200B')).toBeVisible();
    expect(screen.getByRole('paragraph').querySelector('strong')).toBeNull();
  });
});
