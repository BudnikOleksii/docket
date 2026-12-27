import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';

import type { LocaleCode } from '@docket/config/src/i18n/locales';

import { Texts } from '../../../test/render-approval';
import { AnsweredMessage } from './AnsweredMessage';

it.each<{ locale: LocaleCode; name?: string; isResumed: boolean; text: string }>([
  { locale: 'en', isResumed: true, text: 'Posted: supertool #230. The agent can continue.' },
  { locale: 'uk', isResumed: true, text: 'Опубліковано: supertool #230. Агент може продовжити.' },
  { locale: 'en', isResumed: false, text: 'Posted: supertool #230.' },
  { locale: 'uk', isResumed: false, text: 'Опубліковано: supertool #230.' },
  { locale: 'en', name: 'a\u200Bb', isResumed: false, text: 'Posted: aU+200Bb #230.' },
])('says "$text"', ({ locale, name = 'supertool', isResumed, text }) => {
  render(
    <Texts locale={locale}>
      <AnsweredMessage isResumed={isResumed} number="230" repositoryName={name} />
    </Texts>,
  );

  expect(screen.getByRole('status').textContent).toBe(text);
});
