import type { ComponentProps } from 'react';

import { cleanup, render, screen } from '@testing-library/react';
import { IntlProvider } from 'use-intl';
import { describe, expect, it } from 'vitest';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import type { LocaleCode } from '@docket/config/src/i18n/locales';

import { readMessages } from '../../../test/read-messages';
import { RepositoryFailure } from './RepositoryFailure';

type Failure = ComponentProps<typeof RepositoryFailure>['failure'];

const LIMIT_ENDS_AT = '2026-12-24T13:40:00Z';

const renderFailure = (
  locale: LocaleCode,
  failure: Partial<Failure>,
  readAt: string | null = null,
) => {
  cleanup();
  render(
    <IntlProvider
      locale={locale}
      messages={readMessages(locale, I18N_NAMESPACE.item)}
      timeZone="Europe/Kyiv"
    >
      <RepositoryFailure
        failure={{
          code: 'GITHUB_NOT_ANSWERING',
          since: '2026-12-24T12:57:00Z',
          limitEndsAt: null,
          ...failure,
        }}
        repository={{ name: 'supertool', readAt }}
      />
    </IntlProvider>,
  );

  return screen.getByRole('status');
};

describe('RepositoryFailure', () => {
  it.each<{ failure: Partial<Failure>; en: string; uk: string }>([
    {
      failure: { code: 'GITHUB_NOT_ANSWERING' },
      en: 'GitHub does not answer.',
      uk: 'GitHub не відповідає.',
    },
    {
      failure: { code: 'TOKEN_REFUSED' },
      en: 'GitHub refuses the token.',
      uk: 'GitHub відхиляє токен.',
    },
    {
      failure: { code: 'LIMIT_REACHED', limitEndsAt: LIMIT_ENDS_AT },
      en: 'The limit of requests to GitHub is reached until 3:40 PM.',
      uk: 'Ліміт запитів до GitHub вичерпано до 15:40.',
    },
    {
      failure: { code: 'LIMIT_REACHED' },
      en: 'The limit of requests to GitHub is reached.',
      uk: 'Ліміт запитів до GitHub вичерпано.',
    },
    {
      failure: { code: 'ACCESS_DENIED' },
      en: 'The token has no access to supertool.',
      uk: 'Токен не має доступу до supertool.',
    },
    {
      failure: { code: 'CONFIG_NOT_READABLE' },
      en: 'The afk.config.json of supertool is missing or not valid.',
      uk: 'Файл afk.config.json у supertool відсутній або неправильний.',
    },
    {
      failure: { code: 'ANSWER_NOT_READABLE' },
      en: 'An answer of GitHub cannot be read.',
      uk: 'Відповідь GitHub не вдалося прочитати.',
    },
  ])('says "$en" and "$uk"', ({ failure, en, uk }) => {
    expect(renderFailure('en', failure)).toHaveTextContent(en);
    expect(renderFailure('uk', failure)).toHaveTextContent(uk);
  });

  it('says from when the data is', () => {
    expect(renderFailure('en', {}, '2026-12-24T12:50:00Z')).toHaveTextContent(
      'GitHub does not answer. This is the data of December 24 at 2:50 PM.',
    );
  });
});
