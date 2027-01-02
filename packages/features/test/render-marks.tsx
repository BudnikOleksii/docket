import type { ReactElement } from 'react';

import { render } from '@testing-library/react';
import { IntlProvider } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import type { LocaleCode } from '@docket/config/src/i18n/locales';

import { readMessages } from './read-messages';

export const renderMarks = (element: ReactElement, locale: LocaleCode = 'en') =>
  render(
    <IntlProvider
      locale={locale}
      messages={{
        ...readMessages(locale, I18N_NAMESPACE.item),
        ...readMessages(locale, I18N_NAMESPACE.itemMarkSeen),
      }}
      timeZone="Europe/Kyiv"
    >
      {element}
    </IntlProvider>,
  );
