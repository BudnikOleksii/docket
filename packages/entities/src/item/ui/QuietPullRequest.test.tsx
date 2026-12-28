import type { ComponentProps } from 'react';

import { render, screen } from '@testing-library/react';
import { IntlProvider } from 'use-intl';
import { describe, expect, it } from 'vitest';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import type { LocaleCode } from '@docket/config/src/i18n/locales';

import { ItemLink } from '../../../test/ItemLink';
import { readMessages } from '../../../test/read-messages';
import { QuietPullRequest } from './QuietPullRequest';

const PULL_REQUEST = {
  repository: { owner: 'owner', name: 'supertool' },
  number: 222,
  title: 'docs(sdd): add stories 15 to 19',
  url: 'https://github.com/owner/supertool/pull/222',
  mergedAt: '2026-12-24T07:50:02Z',
  isSeen: false,
};
const EMOJI_TITLE = '\u26A0\uFE0F \u{1F469}\u200D\u{1F4BB}';

interface RenderEntryOptions extends Partial<ComponentProps<typeof QuietPullRequest>> {
  locale?: LocaleCode;
}

const renderEntry = ({ locale = 'en', ...props }: RenderEntryOptions = {}) =>
  render(
    <IntlProvider
      locale={locale}
      messages={readMessages(locale, I18N_NAMESPACE.item)}
      timeZone="Europe/Kyiv"
    >
      <QuietPullRequest
        ItemLink={ItemLink}
        isRepositoryShown={false}
        pullRequest={PULL_REQUEST}
        {...props}
      />
    </IntlProvider>,
  );

describe('QuietPullRequest', () => {
  it('shows the number and the title as a link to its page, in English', () => {
    renderEntry();

    const link = screen.getByRole('link', { name: PULL_REQUEST.title });

    expect(link).toHaveAttribute('href', '/owner/supertool/222');
    expect(link).not.toHaveAttribute('lang');
    expect(screen.getByText(PULL_REQUEST.title)).toHaveAttribute('lang', 'en');
    expect(screen.getByText('#222')).toBeVisible();
  });

  it('puts the name of the repository before the number when it is asked to', () => {
    renderEntry({ isRepositoryShown: true });

    expect(screen.getByText('supertool #222')).toBeVisible();
  });

  it('marks a hidden character in the title, also in the name of the link', () => {
    const { container } = renderEntry({ pullRequest: { ...PULL_REQUEST, title: 'a\u202Eb' } });

    expect(screen.getByRole('link', { name: 'aU+202Eb' })).toBeVisible();
    expect(screen.getByText('U+202E').closest('[lang]')).toHaveAttribute('lang', 'en');
    expect(container.textContent).not.toContain('\u202E');
  });

  it('leaves an emoji in the title as it is', () => {
    renderEntry({ pullRequest: { ...PULL_REQUEST, title: EMOJI_TITLE } });

    expect(screen.getByRole('link').textContent).toBe(EMOJI_TITLE);
  });

  it.each([
    { locale: 'en', word: 'Seen' },
    { locale: 'uk', word: 'Бачив' },
  ] as const)('says "$word" about a seen one, with its action', ({ locale, word }) => {
    renderEntry({
      locale,
      pullRequest: { ...PULL_REQUEST, isSeen: true },
      action: <button type="button">Action</button>,
    });

    expect(screen.getByText(word)).toBeVisible();
    expect(screen.getByRole('button')).toBeVisible();
  });

  it('has neither the word nor the action when it never was a row, but its message', () => {
    renderEntry({ action: <button type="button">Action</button>, message: 'Not saved' });

    expect(screen.queryByText('Seen')).not.toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getByText('Not saved')).toBeVisible();
  });
});
