import type { LocaleCode } from '@docket/config/src/i18n/locales';

import type { Messages as AppMessages } from './messages';

declare module 'use-intl' {
  interface AppConfig {
    Locale: LocaleCode;
    Messages: AppMessages;
  }
}
