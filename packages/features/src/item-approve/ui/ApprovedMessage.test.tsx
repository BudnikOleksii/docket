import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';

import type { LocaleCode } from '@docket/config/src/i18n/locales';

import { READ_SHA } from '../../../test/prepare-pull-request';
import { Texts } from '../../../test/render-approval';
import { ApprovedMessage } from './ApprovedMessage';

it.each<{ locale: LocaleCode; name: string; text: string }>([
  { locale: 'en', name: 'supertool', text: 'Approved: supertool #229, commit 0bf46d3.' },
  { locale: 'uk', name: 'supertool', text: 'Схвалено: supertool #229, коміт 0bf46d3.' },
  { locale: 'en', name: 'a\u200Bb', text: 'Approved: aU+200Bb #229, commit 0bf46d3.' },
])('says "$text"', ({ locale, name, text }) => {
  render(
    <Texts locale={locale}>
      <ApprovedMessage headSha={READ_SHA} number="229" repositoryName={name} />
    </Texts>,
  );

  expect(screen.getByRole('status').textContent).toBe(text);
});
