import { cleanup, render, screen, within } from '@testing-library/react';
import { IntlProvider } from 'use-intl';
import { describe, expect, it } from 'vitest';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import type { LocaleCode } from '@docket/config/src/i18n/locales';

import type { AgeBarProps } from './AgeBar';

import { readMessages } from '../../../test/read-messages';
import { QueueLink, SettingsLink } from '../../../test/screen-links';
import { AgeBar } from './AgeBar';

const renderBar = (props: Partial<AgeBarProps> = {}, locale: LocaleCode = 'en') => {
  cleanup();
  render(
    <IntlProvider
      locale={locale}
      messages={readMessages(locale, I18N_NAMESPACE.item)}
      timeZone="Europe/Kyiv"
    >
      <AgeBar
        QueueLink={QueueLink}
        SettingsLink={SettingsLink}
        age={undefined}
        openScreen="queue"
        {...props}
      />
    </IntlProvider>,
  );

  return within(screen.getByRole('navigation')).getAllByRole('link');
};

describe('AgeBar', () => {
  it.each<{ locale: LocaleCode; expected: string[] }>([
    { locale: 'en', expected: ['Queue', 'Settings'] },
    { locale: 'uk', expected: ['Черга', 'Налаштування'] },
  ])('leads to the queue and the settings in the language $locale', ({ locale, expected }) => {
    const linkList = renderBar({}, locale);

    expect(linkList.map(({ textContent }) => textContent)).toEqual(expected);
    expect(linkList.map((link) => link.getAttribute('href'))).toEqual(['/', '/settings']);
  });

  it.each([
    { openScreen: 'queue', expected: ['page', null] },
    { openScreen: 'item', expected: ['true', null] },
    { openScreen: 'settings', expected: [null, 'page'] },
  ] as const)('marks the link of the screen $openScreen', ({ openScreen, expected }) => {
    const linkList = renderBar({ openScreen });

    expect(linkList.map((link) => link.getAttribute('aria-current'))).toEqual(expected);
  });

  it('says how old the data is, if there is any', () => {
    renderBar({ age: '2 minutes ago' });
    expect(screen.getByText('Updated 2 minutes ago')).toBeVisible();

    renderBar();
    expect(screen.queryByText(/Updated/u)).not.toBeInTheDocument();
  });
});
