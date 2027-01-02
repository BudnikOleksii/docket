import type { ComponentProps, ReactElement } from 'react';

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { IntlProvider } from 'use-intl';
import { describe, expect, it, vi } from 'vitest';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import type { LocaleCode } from '@docket/config/src/i18n/locales';
import { getApiProblem } from '@docket/core/src/primitives/api-problem/api-problem';

import { ERROR_500, NOT_READABLE } from '../../../test/api-problems';
import { readMessages } from '../../../test/read-messages';
import { ApiFailure } from './ApiFailure';
import { ApiProblemText } from './ApiProblemText';

const READ_AT = new Date('2026-12-24T12:50:00Z');

const CASE_LIST = [
  {
    name: 'an error of another origin',
    error: new TypeError('fetch failed'),
    en: 'The API does not answer.',
    uk: 'API не відповідає.',
  },
  {
    name: 'an error status',
    error: ERROR_500,
    en: 'The API answered with the error 500.',
    uk: 'API відповів помилкою 500.',
  },
  {
    name: 'an answer that cannot be read',
    error: NOT_READABLE,
    en: 'The answer of the API cannot be read.',
    uk: 'Відповідь API не вдалося прочитати.',
  },
];

const renderInLocale = (locale: LocaleCode, element: ReactElement): HTMLElement => {
  cleanup();

  return render(
    <IntlProvider
      locale={locale}
      messages={readMessages(locale, I18N_NAMESPACE.item)}
      timeZone="Europe/Kyiv"
    >
      {element}
    </IntlProvider>,
  ).container;
};

const renderFailure = (locale: LocaleCode, props: Partial<ComponentProps<typeof ApiFailure>>) =>
  renderInLocale(
    locale,
    <ApiFailure
      hasOlderData={false}
      problem={getApiProblem(ERROR_500)}
      readAt={undefined}
      onTryAgain={() => undefined}
      {...props}
    />,
  );

/** Without the narrow space that some versions of ICU put before PM. */
const getText = (element: HTMLElement): string => element.textContent.replaceAll(/\s/gu, ' ');

describe('ApiProblemText', () => {
  it.each(CASE_LIST)('is "$en" and "$uk" for $name', ({ error, en, uk }) => {
    const text = <ApiProblemText problem={getApiProblem(error)} />;

    expect(renderInLocale('en', text).textContent).toBe(en);
    expect(renderInLocale('uk', text).textContent).toBe(uk);
  });
});

describe('ApiFailure', () => {
  it.each(CASE_LIST)('is an alert without older data after $name', ({ error, en, uk }) => {
    renderFailure('en', { problem: getApiProblem(error) });

    expect(screen.getByRole('alert').textContent).toBe(`${en}Try again`);

    renderFailure('uk', { problem: getApiProblem(error) });

    expect(screen.getByRole('alert').textContent).toBe(`${uk}Спробувати ще раз`);
  });

  it.each(CASE_LIST)('is a status with the time of older data after $name', (testCase) => {
    const props = {
      problem: getApiProblem(testCase.error),
      hasOlderData: true,
      readAt: READ_AT,
    };
    renderFailure('en', props);

    expect(getText(screen.getByRole('status'))).toBe(
      `${testCase.en} This is the data of December 24 at 2:50 PM.Try again`,
    );

    renderFailure('uk', props);

    expect(getText(screen.getByRole('status'))).toBe(
      `${testCase.uk} Дані станом на 24 грудня о 14:50.Спробувати ще раз`,
    );
  });

  it('gives no time when nothing was read, and offers another try', () => {
    const onTryAgain = vi.fn();
    renderFailure('en', { hasOlderData: true, onTryAgain });
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(screen.getByRole('status').textContent).toBe(
      'The API answered with the error 500.Try again',
    );
    expect(onTryAgain).toHaveBeenCalledOnce();
  });
});
