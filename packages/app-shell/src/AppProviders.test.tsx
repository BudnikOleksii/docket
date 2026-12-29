import type { FC } from 'react';

import { act, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { useFormatter, useTranslations } from 'use-intl';
import { describe, expect, it } from 'vitest';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';

import { AppProviders } from './AppProviders';
import { createPreferenceState } from './composition/create-preference-state';
import { usePreferences } from './use-preferences';

const MESSAGES_BY_LOCALE = {
  en: { settings: { title: 'Settings' } },
  uk: { settings: { title: 'Налаштування' } },
};
const PRICE = 1.5;
const TYPED_TEXT = 'typed';

const Page: FC = () => {
  const translate = useTranslations(I18N_NAMESPACE.settings);
  const format = useFormatter();
  const [text, setText] = useState('');

  return (
    <>
      <h1>{translate('title')}</h1>
      <p>{format.number(PRICE)}</p>
      <input
        value={text}
        onChange={(event) => {
          setText(event.target.value);
        }}
      />
    </>
  );
};

const prepareState = () =>
  createPreferenceState({
    keyValueStore: { get: () => null, set: () => undefined, remove: () => undefined },
    languageTagList: ['en'],
  });

const openPage = () => {
  const preferenceState = prepareState();
  render(
    <AppProviders messagesByLocale={MESSAGES_BY_LOCALE} preferenceState={preferenceState}>
      <Page />
    </AppProviders>,
  );

  return {
    chooseUkrainian: () => {
      act(() => {
        preferenceState.changeLocale('uk');
      });
    },
  };
};

describe('AppProviders', () => {
  it('shows the texts and the numbers of a new language', () => {
    const { chooseUkrainian } = openPage();

    expect(screen.getByRole('heading')).toHaveTextContent('Settings');
    expect(screen.getByText('1.5')).toBeVisible();

    chooseUkrainian();

    expect(screen.getByRole('heading')).toHaveTextContent('Налаштування');
    expect(screen.getByText('1,5')).toBeVisible();
  });

  it('keeps the state and the focus of the page when the language changes', () => {
    const { chooseUkrainian } = openPage();
    const field = screen.getByRole('textbox');
    field.focus();
    fireEvent.change(field, { target: { value: TYPED_TEXT } });
    chooseUkrainian();

    expect(screen.getByRole('textbox')).toBe(field);
    expect(field).toHaveFocus();
    expect(field).toHaveValue(TYPED_TEXT);
  });
});

describe('usePreferences', () => {
  it('gives the current values after each change', () => {
    const preferenceState = prepareState();
    const Values: FC = () => {
      const { theme, locale } = usePreferences(preferenceState);

      return <p>{`${theme} ${locale}`}</p>;
    };
    render(<Values />);

    expect(screen.getByText('system en')).toBeVisible();

    act(() => {
      preferenceState.changeTheme('dark');
    });
    act(() => {
      preferenceState.changeLocale('uk');
    });

    expect(screen.getByText('dark uk')).toBeVisible();
  });
});
