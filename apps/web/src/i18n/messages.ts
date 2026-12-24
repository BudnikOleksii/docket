import type { LocaleCode } from '@docket/config/src/i18n/locales';

import enHomePage from '../../messages/en/home-page.json';
import ukHomePage from '../../messages/uk/home-page.json';

const EN_MESSAGES = { homePage: enHomePage };

export type Messages = typeof EN_MESSAGES;

export const MESSAGES_BY_LOCALE: Record<LocaleCode, Messages> = {
  en: EN_MESSAGES,
  uk: { homePage: ukHomePage },
};
